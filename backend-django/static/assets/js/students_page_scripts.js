document.addEventListener("DOMContentLoaded", function () {
	// Hide the top up button for only for this page  it was not working on when i put other javascript file that why add here 
    const backTop = document.querySelector('.back-top');
    if (window.location.pathname.includes('/students/')) {
        if (backTop) {
            backTop.style.display = 'none';
            window.addEventListener('scroll', () => backTop.style.display = 'none');
        }
    }

    // Payment History Modal Handler
    const paymentHistoryButtons = document.querySelectorAll('.payment-history-btn');
    paymentHistoryButtons.forEach(button => {
        button.addEventListener('click', function() {
            const studentName = this.getAttribute('data-student-name');
            const paymentDataRaw = this.getAttribute('data-payment-data');
            const inrTotal = this.getAttribute('data-inr-total');

            // Set student name in modal
            document.getElementById('paymentStudentName').textContent = studentName;
            document.getElementById('totalINR').textContent = parseFloat(inrTotal).toLocaleString('en-IN');

            let paymentData = {};
            try {
                paymentData = JSON.parse(paymentDataRaw);
            } catch (e) {
                console.error('Error parsing payment data:', e);
                paymentData = {};
            }

            // Populate summary cards
            populatePaymentSummary(paymentData);
            
            // Create chart
            createPaymentChart(paymentData);
            
            // Populate transaction history
            populateTransactionHistory(paymentData);
        });
    });

    // Function to populate payment summary cards
    function populatePaymentSummary(paymentData) {
        const summaryContainer = document.getElementById('paymentSummaryCards');
        summaryContainer.innerHTML = '';

        const currencies = Object.keys(paymentData);
        
        if (currencies.length === 0) {
            summaryContainer.innerHTML = `
                <div class="col-12">
                    <div class="alert alert-info text-center">
                        <i class="bi bi-info-circle me-2"></i>No payment history found for this student.
                    </div>
                </div>
            `;
            return;
        }

        currencies.forEach(currency => {
            const data = paymentData[currency];
            const currencySymbol = getCurrencySymbol(currency);
            
            const cardHtml = `
                <div class="col-md-4 mb-3">
                    <div class="card border-0 shadow-sm h-100">
                        <div class="card-body text-center">
                            <div class="d-flex align-items-center justify-content-center mb-2">
                                <i class="bi bi-currency-exchange fs-1 text-primary me-2"></i>
                                <div>
                                    <h4 class="mb-0">${currencySymbol}${parseFloat(data.total).toLocaleString()}</h4>
                                    <small class="text-muted">${currency}</small>
                                </div>
                            </div>
                            <p class="text-muted mb-0">${data.count} Transaction${data.count !== 1 ? 's' : ''}</p>
                        </div>
                    </div>
                </div>
            `;
            summaryContainer.innerHTML += cardHtml;
        });
    }

    // Function to get currency symbol
    function getCurrencySymbol(currency) {
        const symbols = {
            'INR': '₹',
            'USD': '$',
            'EUR': '€',
            'GBP': '£',
            'JPY': '¥'
        };
        return symbols[currency] || currency + ' ';
    }

    // Function to create payment chart
    function createPaymentChart(paymentData) {
        const ctx = document.getElementById('paymentChart').getContext('2d');
        
        // Destroy existing chart if it exists
        if (window.paymentChart instanceof Chart) {
            window.paymentChart.destroy();
        }

        const currencies = Object.keys(paymentData);
        const totals = currencies.map(currency => paymentData[currency].total);
        
        if (currencies.length === 0) {
            ctx.canvas.style.display = 'none';
            return;
        }
        
        ctx.canvas.style.display = 'block';

        const colors = [
            'rgba(23, 145, 164, 0.8)',
            'rgba(40, 167, 69, 0.8)',
            'rgba(255, 193, 7, 0.8)',
            'rgba(220, 53, 69, 0.8)',
            'rgba(108, 117, 125, 0.8)'
        ];

        window.paymentChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: currencies,
                datasets: [{
                    data: totals,
                    backgroundColor: colors.slice(0, currencies.length),
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const currency = context.label;
                                const value = context.parsed;
                                const symbol = getCurrencySymbol(currency);
                                return `${currency}: ${symbol}${parseFloat(value).toLocaleString()}`;
                            }
                        }
                    }
                }
            }
        });
    }

    // Function to populate transaction history
    function populateTransactionHistory(paymentData) {
        const tableBody = document.getElementById('transactionHistoryTable');
        tableBody.innerHTML = '';

        let allTransactions = [];
        
        // Collect all transactions from all currencies
        Object.keys(paymentData).forEach(currency => {
            const currencySymbol = getCurrencySymbol(currency);
            paymentData[currency].transactions.forEach(transaction => {
                allTransactions.push({
                    ...transaction,
                    currency: currency,
                    currencySymbol: currencySymbol
                });
            });
        });

        // Sort transactions by date (newest first)
        allTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));

        if (allTransactions.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center text-muted">No transactions found</td>
                </tr>
            `;
            return;
        }

        allTransactions.forEach(transaction => {
            const row = `
                <tr>
                    <td>
                        <span class="fw-bold">${transaction.id}</span>
                    </td>
                    <td>${formatDate(transaction.date)}</td>
                    <td>
                        <span class="badge bg-light text-light" style="backgourond-color:white !important;">${transaction.type}</span>
                    </td>
                    <td>
                        <span class="badge bg-primary">${transaction.method}</span>
                    </td>
                    <td class="fw-bold text-success">
                        ${transaction.currencySymbol}${parseFloat(transaction.amount).toLocaleString()}
                    </td>
                </tr>
            `;
            tableBody.innerHTML += row;
        });
    }

    // Function to format date
    function formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    // Modal population logic for student details (keeping existing functionality)
    const viewButtons = document.querySelectorAll('.view-student-btn');
    viewButtons.forEach(button => {
        button.addEventListener('click', () => {
            document.getElementById('modalStudentName').textContent = button.getAttribute('data-name');
            document.getElementById('modalStudentEmail').textContent = button.getAttribute('data-email');
            document.getElementById('modalStudentUserName').textContent = button.getAttribute('data-username');
            document.getElementById('modalStudentJoinDate').textContent = button.getAttribute('data-join');
            document.getElementById('modalStudentCourses').textContent = button.getAttribute('data-courses');
            document.getElementById('modalStudentSpent').textContent = button.getAttribute('data-spent');
            document.getElementById('modalStudentProgress').textContent = button.getAttribute('data-progress');
			
			function setFieldValue(wrapperId, fieldId, value) {
				const wrapper = document.getElementById(wrapperId);
				const field = document.getElementById(fieldId);

				if (!value || value === 'None' || value === '-') {
					wrapper.style.display = 'none';
				} else {
					field.textContent = value;
					wrapper.style.display = 'block';
				}
			}
			
			const phone = button.getAttribute('data-phone');
			const city = button.getAttribute('data-city');
			const address = button.getAttribute('data-address');
			const state = button.getAttribute('data-state');
			const country = button.getAttribute('data-country');
			const pin_code = button.getAttribute('data-pin_code');
			setFieldValue('modalPhoneWrapper', 'modalStudentPhone', phone);
			setFieldValue('modalAddressWrapper', 'modalStudentAddress', address);
			setFieldValue('modalCityWrapper', 'modalStudentCity', city);
			setFieldValue('modalStateWrapper', 'modalStudentState', state);
			setFieldValue('modalCountryWrapper', 'modalStudentCountry', country);
			setFieldValue('modalPinCodeWrapper', 'modalStudentPinCode', pin_code);

            const imgSrc = button.getAttribute('data-image');
			const initial = button.getAttribute("data-initial");
            const modalImageWrapper = document.getElementById('modalImageWrapper');
			modalImageWrapper.innerHTML = '';

			if (imgSrc) {
				modalImageWrapper.innerHTML = `<img id="modalStudentImage" src="${imgSrc}" alt="Profile Picture" class="rounded-circle img-thumbnail" style="width: 150px; height: 150px; object-fit: cover;">`;
			} else {
				modalImageWrapper.innerHTML = `
					<div class="rounded-circle bg-secondary text-white d-flex align-items-center justify-content-center fw-bold" style="width: 140px; height: 140px; font-size: 40px; object-fit: cover;">
						${initial}
					</div>
				`;
			}

			// Load course JSON from hidden script
			const studentId = button.getAttribute('data-student-id');
			const scriptTag = document.getElementById(`student-courses-${studentId}`);

			if (!scriptTag) {
				console.error("Script tag not found for student ID:", studentId);
				return;
			}

			let courses = [];
			try {
				const rawJSON = scriptTag.textContent.trim();
				courses = JSON.parse(rawJSON);
			} catch (err) {
				console.error("Failed to parse courses JSON:", err, scriptTag.textContent);
			}

			const modalCoursesList = document.getElementById('modalCoursesList');
			modalCoursesList.innerHTML = '';

			if (courses.length === 0) {
				modalCoursesList.innerHTML = '<p class="text-muted">No courses enrolled.</p>';
			} else {
				courses.forEach(course => {
					const courseHTML = `
						<div class="col">
							<div class="d-flex border rounded p-2 align-items-center">
								<img src="${course.image}" alt="${course.title}" class="rounded me-3" style="width: 60px; height: 60px; object-fit: cover;">
								<div class="flex-grow-1">
									<h6 class="mb-1">${course.title}</h6>
									<div class="progress" style="height: 5px;">
										<div class="progress-bar bg-success" role="progressbar" style="width: ${course.progress}%;" aria-valuenow="${course.progress}" aria-valuemin="0" aria-valuemax="100"></div>
									</div>
									<small>${course.progress}% completed</small>
								</div>
							</div>
						</div>
					`;
					modalCoursesList.innerHTML += courseHTML;
				});
			}
		});
	});

	// Message button handler (keeping existing functionality)
	const messageButtons = document.querySelectorAll('.btn[data-bs-title="Message"], .btn[title="Message"]');
	const recipientEmailInput = document.getElementById('recipientEmail');

	messageButtons.forEach(button => {
		button.addEventListener('click', function () {
			const email = button.closest('tr').querySelector('[data-email]').getAttribute('data-email');
			recipientEmailInput.value = email;

			const messageModal = new bootstrap.Modal(document.getElementById('sendMessageModal'));
			messageModal.show();
		});
	});
});

// Send message form handler (keeping existing functionality)
document.getElementById("sendMessageForm").addEventListener("submit", function (event) {
    event.preventDefault();

    const form = this;
    const sendBtn = form.querySelector('button[type="submit"]');
    const spinner = sendBtn.querySelector('.spinner-border');
    const btnText = sendBtn.querySelector('.btn-text');
    const url = sendBtn.dataset.url;

    sendBtn.disabled = true;
    btnText.textContent = 'Sending...';
    spinner.classList.remove('d-none');

    const formData = new FormData(form);

    fetch(url, {
        method: "POST",
        headers: {
            'X-CSRFToken': document.querySelector('[name=csrfmiddlewaretoken]')?.value || ''
        },
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        sendBtn.disabled = false;
        btnText.textContent = 'Send';
        spinner.classList.add('d-none');

        if (data.success) {
            const sendModal = bootstrap.Modal.getInstance(document.getElementById('sendMessageModal'));
            sendModal.hide();

            const successModal = new bootstrap.Modal(document.getElementById('successMessageModal'));
            successModal.show();

            form.reset();
        } else {
            alert("Failed to send message: " + data.error);
        }
    })
    .catch(error => {
        console.error("Error sending message:", error);
        sendBtn.disabled = false;
        btnText.textContent = 'Send';
        spinner.classList.add('d-none');
        alert("Something went wrong.");
    });
});