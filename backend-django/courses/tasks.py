# courses/tasks.py
from celery import shared_task
import requests
from django.conf import settings
from .models import Course, StudentReviews
from datetime import datetime, timezone

@shared_task
def fetch_udemy_reviews_today():

    courses = Course.objects.all()
    total_saved = 0
    total_skipped = 0
    errors = []

    udemy_token = getattr(settings, "UDEMY_INSTRUCTOR_API", None)
    if not udemy_token:
        errors.append({"error": "Udemy token not configured."})
        return {"saved": total_saved, "skipped_existing": total_skipped, "errors": errors}

    headers = {
        "Authorization": f"Bearer {udemy_token}",
        "Accept": "application/json, text/plain, */*",
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0"
    }
    print(udemy_token)
    # Get today's date in UTC
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)

    for course in courses:
        if not course.udemy_course_id:
            continue  # Skip non-Udemy courses

        url = (
    f"https://www.udemy.com/instructor-api/v1/taught-courses/reviews/"
    f"?course={course.udemy_course_id}&ordering=-created&page_size=100&page=1")
        try:
            while url:
                resp = requests.get(url, headers=headers)

                if resp.status_code != 200:
                    errors.append({
                        "course": course.title,
                        "course_id": course.udemy_course_id,
                        "status_code": resp.status_code,
                        "body": resp.text,
                    })
                    break

                data = resp.json()
                reviews = data.get("results", [])

                for r in reviews:
                    # # Skip reviews not created today
                    # review_created = r.get("created")
                    # if review_created:
                    #     review_created_dt = datetime.fromisoformat(review_created.replace("Z", "+00:00"))
                    #     if review_created_dt < today_start:
                    #         continue  # Skip older reviews

                    try:
                        obj, created = StudentReviews.objects.update_or_create(
                            review_id=r.get("id"),
                            defaults={
                                "course": course,
                                "content": r.get("content", ""),
                                "rating": r.get("rating", 0.0),
                                "created": r.get("created"),
                                "review_modified": r.get("user_modified"),
                                "reviewer_name": r.get("user", {}).get("name", "Anonymous"),
                            },
                        )
                        if created:
                            total_saved += 1
                        else:
                            total_skipped += 1
                    except Exception as e:
                        errors.append({
                            "course": course.title,
                            "review_id": r.get("id"),
                            "error": str(e),
                        })

                # Stop if next page exists and all remaining reviews are older than today
                next_url = data.get("next")
                if not next_url:
                    break
                url = next_url

        except requests.RequestException as e:
            errors.append({
                "course": course.title,
                "course_id": course.udemy_course_id,
                "error": str(e),
            })

    return {"saved": total_saved, "skipped_existing": total_skipped, "errors": errors}
