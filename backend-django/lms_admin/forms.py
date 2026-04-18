from django import forms
from courses.models import Category, Course, CourseSection, Lesson
from django_ckeditor_5.widgets import CKEditor5Widget


class CategoryForm(forms.ModelForm):
    class Meta:
        model = Category
        fields = '__all__'


class CourseForm(forms.ModelForm):
    class Meta:
        model = Course
        fields = '__all__'
        widgets = {
              "text": CKEditor5Widget(
                  attrs={"class": "django_ckeditor_5"}, config_name="extends"
              )
          }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Set placeholders for each field
        self.fields['course_description'].required = False
        self.fields['title'].widget.attrs['placeholder'] = 'Enter course title'
        self.fields['subtitle'].widget.attrs['placeholder'] = 'Enter course subtitle'
        self.fields['slug'].widget.attrs['placeholder'] = 'Enter slug'
        self.fields['category'].widget.attrs['class'] = 'bg-light'
        self.fields['category'].empty_label = 'Select a category'
        self.fields['complexity'].widget.attrs['class'] = 'bg-light'
        self.fields['currency_code'].widget.attrs['class'] = 'bg-light'
        self.fields['course_type'].widget.attrs['class'] = 'bg-light'
        self.fields['promo_video'].widget.attrs['placeholder'] = 'Enter promo video URL'



class CourseSectionForm(forms.ModelForm):
    class Meta:
        model = CourseSection
        fields = '__all__'
        

class LessonForm(forms.ModelForm):
    class Meta:
        model = Lesson
        fields = ['lesson_title', 'lesson_type', 'video_source', 'lesson_content', 'video_playback_time', 'upload_resource', 'enable_preview', 'is_locked']
        widgets = {
              "lesson_content": CKEditor5Widget(
                  attrs={"class": "django_ckeditor_5"}, config_name="extends"
              )
          }
        
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields['lesson_type'].widget.attrs['class'] = 'bg-light'


class ConsoleLogin(forms.Form):
    email = forms.EmailField(widget=forms.EmailInput(attrs={
        'class': 'form-control',
        'placeholder': 'E-mail'
    }))
    password = forms.CharField(widget=forms.PasswordInput(attrs={
        'class': 'form-control',
        'placeholder': 'Password'
    }))