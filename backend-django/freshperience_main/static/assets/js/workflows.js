        function formatDateDMY(dateString) {
            const date = new Date(dateString);
            const day = String(date.getDate()).padStart(2, '0');      // Day with leading zero
            const month = String(date.getMonth() + 1).padStart(2, '0'); // Month with leading zero
            const year = date.getFullYear();
            return `${day}/${month}/${year}`;
            }
        (() => {
            let emailSendingTimes = [];
            let emailTemplates  = [];
            const BASE_URL = window.location.origin;

            // Load Delay Times
            async function loadDelayTimes() {
                try {
                    const res = await fetch(`${BASE_URL}/api/v1/emails/get-all-delay-times/`);
                    const result = await res.json();

                    if (result.status === "success") {
                        emailSendingTimes = result.data;
                        console.log("Delay Times Loaded:", emailSendingTimes);
                    } else {
                        console.error("Failed to load delay times:", result.message);
                    }
                } catch (error) {
                    console.error("Error fetching delay times:", error);
                }
            }

            // Load Email Templates
            async function loadEmailTemplates() {
                try {
                    const res = await fetch(`${BASE_URL}/api/v1/emails/email-templates/`);
                    const result = await res.json();

                    if (result.status === "success") {
                        emailTemplates = result.data;
                        console.log("Email Templates Loaded:", emailTemplates);
                    } else {
                        console.error("Failed to load templates:", result.message);
                    }
                } catch (error) {
                    console.error("Error fetching templates:", error);
                }
            }

            let workflows = [];
            let currentEditingWorkflow = null;

            // API URLs - Update these to match your Django URLs

            const API_URLS = {
                workflows: `${BASE_URL}/api/v1/emails/workflow-all/`,
                createVisual: `${BASE_URL}/api/v1/emails/visual-workflow/create/`,
                updateVisual: `${BASE_URL}/api/v1/emails/visual-workflow/{id}/update/`,
                deleteWorkflow: `${BASE_URL}/api/v1/emails/workflow/{id}/delete/`
            };

            // DOM Elements
            const workflowsTableBody = document.querySelector('#workflowsTable tbody');
            const workflowsTableContainer = document.getElementById('workflowsTableContainer');
            const noWorkflowsMessage = document.getElementById('noWorkflowsMessage');
            const btnCreateFirstWorkflow = document.getElementById('btnCreateFirstWorkflow');
            const setupAlert = document.getElementById('toastContainer');

            // Initialize
            async function init() {
                showLoading();
                try {
                    await loadDependencies();
                    await loadWorkflows();
                    setupEventListeners();
                } catch (error) {
                    console.error('Initialization error:', error);
                    showErrorMessage('Failed to initialize the application');
                } finally {
                    hideLoading();
                }
            }

            // Loading states
            function showLoading() {
                document.body.classList.add('loading');
            }

            function hideLoading() {
                document.body.classList.remove('loading');
            }

            // Load dependencies (sending times, templates)
            async function loadDependencies() {
                try {
                    await loadDelayTimes();
                    await loadEmailTemplates();
                    checkSetupRequirements();
                } catch (error) {
                    console.error("Error loading dependencies:", error);
                    showErrorMessage("Failed to load dependencies");
                }
            }

            // Load all workflows
            async function loadWorkflows() {
                try {
                    showLoading();

                    const response = await fetch(API_URLS.workflows);
                    console.log("response", response)
                    const result = await response.json();

                    console.log("API Workflows Response:", result);

                    if (!response.ok || result.status !== "success") {
                        throw new Error(result.message || "Failed to fetch workflows");
                    }

                    // Assign the fetched workflows to the global variable
                    workflows = result.data || [];

                    // Render workflows in UI
                console.log("i'm here 753");

                    renderWorkflows();

                } catch (error) {
                    console.error("Error loading workflows:", error);
                    showErrorMessage(error.message || "Failed to load workflows");
                } finally {
                    hideLoading();
                }
            }


            // Render workflows table
            function renderWorkflows() {
                console.log("i'm here 766")
                if (workflows.length === 0) {
                    workflowsTableContainer.style.display = 'none';
                    noWorkflowsMessage.style.display = 'block';
                    btnCreateFirstWorkflow.style.display = (emailSendingTimes.length > 0 && emailTemplates.length > 0) ? 'inline-block' : 'none';
                    return;
                }

                noWorkflowsMessage.style.display = 'none';
                workflowsTableContainer.style.display = 'block';
                workflowsTableBody.innerHTML = '';

                workflows.forEach((workflow, index) => {
                    const tr = document.createElement('tr');
                    tr.className = 'fade-in';
                    tr.style.animationDelay = `${index * 0.1}s`;
                    
                    // Determine workflow configuration display
                    let configDisplay = '';
                    if (workflow.is_visual) {
                        const stepCount = workflow.steps ? workflow.steps.length : 0;
                        configDisplay = `<span class="badge bg-primary" style="background-color: #19A2B8 !important;">${stepCount} steps</span>`;
                    } else {
                        configDisplay = `
                            <div class="d-flex flex-column gap-1">
                                <span class="badge bg-secondary">${getSendingTimeName(workflow.delay_time?.id)}</span>
                                <small class="text-muted">${getTemplateName(workflow.email_template?.id)}</small>
                            </div>
                        `;
                    }

                    tr.innerHTML = `
                        <td>
                            <div class="d-flex align-items-center">
                                <i class="bi ${workflow.is_visual ? 'bi-diagram-3 text-primary' : 'bi-list-ul text-secondary'} me-2"></i>
                                <strong>${workflow.name}</strong>
                            </div>
                        </td>
                        <td>
                            <span class="badge ${
                                workflow.sending_reason === 'checkout' ? 'bg-danger' :
                                workflow.sending_reason === 'add_to_cart' ? 'bg-warning text-dark' :
                                'bg-info'
                            }">
                                <i class="bi ${
                                    workflow.sending_reason === 'checkout' ? 'bi-credit-card' :
                                    workflow.sending_reason === 'add_to_cart' ? 'bi-cart-plus' :
                                    'bi-person-plus'
                                } me-1"></i>
                                ${formatSendingReason(workflow.sending_reason)}
                            </span>
                        </td>
                        <td>${configDisplay}</td>
                        <td>
                            <span class="badge ${workflow.active ? 'bg-success' : 'bg-secondary'}">
                                <i class="bi ${workflow.active ? 'bi-check-circle' : 'bi-pause-circle'} me-1"></i>
                                ${workflow.active ? 'Active' : 'Inactive'}
                            </span>
                        </td>
                        <td class="text-muted">
                            <i class="bi bi-calendar me-1"></i>
                             ${formatDateDMY(workflow.created_at)}
                        </td>
                        <td>
                            <div class="btn-group" role="group">
                                <button class="btn btn-sm" style="background-color: #19A2B8 !important; color:white;" onclick="editWorkflow(${workflow.id})" title="Edit Workflow">
                                    <i class="bi bi-pencil"></i>
                                </button>
                                <button class="btn btn-sm btn-outline-danger" onclick="deleteWorkflow(${workflow.id})" title="Delete Workflow">
                                    <i class="bi bi-trash"></i>
                                </button>
                            </div>
                        </td>
                    `;

                    workflowsTableBody.appendChild(tr);
                });
            }
            // Check setup requirements
            function checkSetupRequirements() {
                console.log(emailSendingTimes.length)
                console.log(emailTemplates.length)
                const needSendingTimes = emailSendingTimes.length === 0;
                const needTemplates = emailTemplates.length === 0;

                if (needSendingTimes || needTemplates) {
                    setupAlert.classList.remove('d-none');
                    const setupList = document.getElementById('setupList');
                    const setupButtons = document.getElementById('setupButtons');
                    
                    setupList.innerHTML = '';
                    setupButtons.innerHTML = '';

                    if (needSendingTimes) {
                        const li = document.createElement('li');
                        li.innerHTML = 'At least one <strong>Email Sending Time</strong> configuration';
                        setupList.appendChild(li);

                        const btn = document.createElement('a');
                        btn.href = '#';
                        btn.className = 'btn btn-sm btn-outline-primary me-2';
                        btn.innerHTML = '<i class="bi bi-clock me-1"></i>Add Sending Times';
                        btn.onclick = () => showInfoMessage('This would redirect to Email Sending Time management');
                        setupButtons.appendChild(btn);
                    }

                    if (needTemplates) {
                        const li = document.createElement('li');
                        li.innerHTML = 'At least one <strong>Email Template</strong>';
                        setupList.appendChild(li);

                        const btn = document.createElement('a');
                        btn.href = '#';
                        btn.className = 'btn btn-sm btn-outline-success';
                        btn.innerHTML = '<i class="bi bi-envelope-paper me-1"></i>Create Templates';
                        btn.onclick = () => showInfoMessage('This would redirect to Email Template management');
                        setupButtons.appendChild(btn);
                    }
                } else {
                    setupAlert.classList.add('d-none');
                }
            }

            // Utility functions
            function getSendingTimeName(id) {
                const st = emailSendingTimes.find(t => String(t.id) === String(id));
                return st ? `${st.delay_time} ${st.time_type}${parseInt(st.delay_time) > 1 ? 's' : ''}` : 'Unknown';
            }

            function getTemplateName(id) {
                const template = emailTemplates.find(t => String(t.id) === String(id));
                return template ? template.name : 'Unknown';
            }

            function formatSendingReason(reason) {
                const reasonMap = {
                    'subscription': 'Subscription',
                    'add_to_cart': 'Add to Cart',
                    'checkout': 'Checkout'
                };
                return reasonMap[reason] || reason;
            }

            // Fix the openVisualWorkflow function
            window.openVisualWorkflow = function() {
                console.log('Opening visual workflow modal...');
                
                // Reset form values
                document.getElementById('visualWorkflowName').value = '';
                document.getElementById('visualSendingReason').value = 'add_to_cart';
                document.getElementById('visualWorkflowActive').checked = true;
                currentEditingWorkflow = null;
                
                // Reset modal title
                document.getElementById('visualWorkflowModalLabel').innerHTML = '<i class="bi bi-diagram-3 me-2"></i>Create Visual Workflow';
                
                // Reset canvas
                resetVisualCanvas();
                
                // Close sidebar if open
                closeVisualSidebar();
                
                // Force show the modal - this ensures it works even after previous saves
                const modalElement = document.getElementById('visualWorkflowModal');
                
                // Remove any existing backdrop
                document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
                
                // Remove modal-open class from body if it exists
                document.body.classList.remove('modal-open');
                document.body.style.overflow = '';
                document.body.style.paddingRight = '';
                
                // Create new modal instance
                const modal = new bootstrap.Modal(modalElement, {
                    backdrop: 'static',
                    keyboard: true
                });
                
                // Show the modal
                modal.show();
            };

            function resetVisualCanvas() {
                const canvas = document.getElementById('visualWorkflowCanvas');
                canvas.innerHTML = `
                    <div class="workflow-step fade-in" data-step-type="trigger" data-step-id="trigger-1">
                        <div class="step-header">
                            <div class="d-flex align-items-center">
                                <div class="step-icon step-trigger">
                                    <i class="bi bi-play-fill"></i>
                                </div>
                                <div>
                                    <h6 class="mb-1 text-dark">Trigger</h6>
                                    <small class="text-dark">When event occurs</small>
                                </div>
                            </div>
                            <div class="step-actions">
                            </div>
                        </div>
                        <div class="step-content">
                            <div class="step-preview">
                                <h6>Add to Cart</h6>
                                <p>Triggers when user adds item to cart</p>
                            </div>
                        </div>
                        <div class="step-connector"></div>
                    </div>
                    <div class="add-step-btn" onclick="showAddStepMenu(event)">
                        <i class="bi bi-plus"></i>
                    </div>
                `;
            }

            // Visual workflow step management
                window.showAddStepMenu = function(event) {
                event.preventDefault();
                event.stopPropagation();

                const menu = document.getElementById('addStepMenu');
                menu.style.display = 'block'; // So we can measure dimensions
                menu.classList.add('show');

                const menuRect = menu.getBoundingClientRect();
                const viewportWidth = window.innerWidth;
                const viewportHeight = window.innerHeight;

                let left = event.pageX - 105;
                let top = event.pageY - 60;

                // If menu goes past right edge
                if (left + menuRect.width > viewportWidth) {
                    left = viewportWidth - menuRect.width - 10; // 10px padding
                }

                // If menu goes past bottom edge
                if (top + menuRect.height > viewportHeight) {
                    top = viewportHeight - menuRect.height - 10; // 10px padding
                }

                // If menu goes above the top
                if (top < 0) top = 10;
                // If menu goes to left of screen
                if (left < 0) left = 10;

                menu.style.left = left + 'px';
                menu.style.top = top + 'px';
            };


            window.addVisualStep = function(type) {
                event.preventDefault();
                hideAddStepMenu();
                const stepId = type + '-' + Date.now();
                
                let stepHtml = '';
                if (type === 'delay') {
                    stepHtml = createDelayStepHtml(stepId);
                } else if (type === 'action') {
                    stepHtml = createActionStepHtml(stepId);
                }

                const addBtn = document.querySelector('.add-step-btn');
                addBtn.insertAdjacentHTML('beforebegin', stepHtml);
                
                setTimeout(() => editVisualStep(stepId), 100);
            };

           function createDelayStepHtml(stepId, existingStep = null) {
                const delayTimeId = existingStep?.step_data?.delay_time_id || null;
                const selectedTime = delayTimeId ? emailSendingTimes.find(t => t.id == delayTimeId) : null;
                
                return `
                    <div class="workflow-step fade-in" data-step-type="delay" data-step-id="${stepId}" data-delay-time-id="${delayTimeId || ''}">
                        <div class="step-header">
                            <div class="d-flex align-items-center">
                                <div class="step-icon step-delay">
                                    <i class="bi bi-clock"></i>
                                </div>
                                <div>
                                    <h6 class="mb-1 text-dark">Delay</h6>
                                    <small class="text-dark">Wait for specific time</small>
                                </div>
                            </div>
                            <div class="step-actions">
                                <button onclick="editVisualStep('${stepId}')" title="Edit Step">
                                    <i class="bi bi-pencil"></i>
                                </button>
                                <button onclick="deleteVisualStep('${stepId}')" title="Delete Step">
                                    <i class="bi bi-trash"></i>
                                </button>
                            </div>
                        </div>
                        <div class="step-content">
                            <div class="step-preview">
                                <h6>${selectedTime ? `${selectedTime.delay_time} ${selectedTime.time_type}${parseInt(selectedTime.delay_time) > 1 ? 's' : ''}` : 'Select Hour'}</h6>
                                <p>${selectedTime ? `Wait ${selectedTime.delay_time} ${selectedTime.time_type}${parseInt(selectedTime.delay_time) > 1 ? 's' : ''} before next step` : 'Wait selected hour before next step'}</p>
                            </div>
                        </div>
                        <div class="step-connector"></div>
                    </div>
                `;
            }

            function createActionStepHtml(stepId, existingStep = null) {
                const templateId = existingStep?.step_data?.email_template_id || null;
                const selectedTemplate = templateId ? emailTemplates.find(t => t.id == templateId) : null;
                
                return `
                    <div class="workflow-step fade-in" data-step-type="action" data-step-id="${stepId}" data-template-id="${templateId || ''}">
                        <div class="step-header">
                            <div class="d-flex align-items-center">
                                <div class="step-icon step-action">
                                    <i class="bi bi-envelope"></i>
                                </div>
                                <div>
                                    <h6 class="mb-1 text-dark">Action</h6>
                                    <small class="text-dark">Send Email</small>
                                </div>
                            </div>
                            <div class="step-actions">
                                <button onclick="editVisualStep('${stepId}')" title="Edit Step">
                                    <i class="bi bi-pencil"></i>
                                </button>
                                <button onclick="deleteVisualStep('${stepId}')" title="Delete Step">
                                    <i class="bi bi-trash"></i>
                                </button>
                            </div>
                        </div>
                        <div class="step-content">
                            <div class="step-preview">
                                ${selectedTemplate ? `
                                    <h6>${selectedTemplate.name}</h6>
                                    <p>${selectedTemplate.subject}</p>
                                    <div class="badge-status mt-2">
                                        <span class="status-dot" style="background: #28a745;"></span>
                                        <span>Ready to send</span>
                                    </div>
                                ` : `
                                    <h6>Send Email</h6>
                                    <p>Select an email template</p>
                                    <div class="badge-status mt-2">
                                        <span class="status-dot" style="background: #ffc107;"></span>
                                        <span>Needs configuration</span>
                                    </div>
                                `}
                            </div>
                        </div>
                        <div class="step-connector"></div>
                    </div>
                `;
            }
            window.editVisualStep = function(stepId) {
                const step = document.querySelector(`[data-step-id="${stepId}"]`);
                if (!step) return;

                const stepType = step.dataset.stepType;

                // Get current values from data attributes instead of DOM elements
                let currentDelayId = step.dataset.delayTimeId || null;
                let currentTriggerEvent = step.dataset.triggerEvent || null;
                let currentTemplateId = step.dataset.templateId || null;

                document.querySelectorAll('.workflow-step').forEach(s => s.classList.remove('selected'));
                step.classList.add('selected');

                let content = createStepEditContent(stepType, stepId, {
                    delayId: currentDelayId,
                    triggerEvent: currentTriggerEvent,
                    templateId: currentTemplateId
                });

                document.getElementById('visualSidebarTitle').innerHTML =
                    `<i class="bi bi-pencil me-2"></i>Edit ${stepType.charAt(0).toUpperCase() + stepType.slice(1)}`;
                document.getElementById('visualSidebarContent').innerHTML = content + `
                    <div class="mt-4">
                        <button class="btn btn-primary w-100" style="background: rgb(52 105 158);" onclick="saveVisualStep('${stepId}')">
                            <i class="bi bi-check2 me-2"></i>Save Changes
                        </button>
                    </div>
                `;

                document.getElementById('visualSidebar').classList.add('open', 'slide-in');
            };

            // 5. Update the createStepEditContent function to properly handle existing data
            function createStepEditContent(stepType, stepId, existingData = {}) {
                if (stepType === 'delay') {
                    return `
                        <div class="form-group mb-3">
                            <label class="form-label">
                                <i class="bi bi-clock me-1"></i>Delay Time
                            </label>
                            <select class="form-control" id="delayTime_${stepId}" onchange="updateVisualDelayPreview('${stepId}')">
                                <option value="">Select the delay time</option>
                                ${emailSendingTimes.map(time => 
                                    `<option value="${time.id}" ${String(time.id) === String(existingData.delayId) ? 'selected' : ''}>
                                        ${time.delay_time} ${time.time_type}${parseInt(time.delay_time) > 1 ? 's' : ''}
                                    </option>`
                                ).join('')}
                            </select>
                        </div>
                    `;
                }
                else if (stepType === 'trigger') {
                    return `
                        <div class="form-group mb-3">
                            <label class="form-label">
                                <i class="bi bi-arrow-right me-1"></i>Trigger Event
                            </label>
                            <select class="form-control" id="triggerEvent_${stepId}">
                                <option value="subscription" ${existingData.triggerEvent === 'subscription' ? 'selected' : ''}>Subscription</option>
                                <option value="add_to_cart" ${existingData.triggerEvent === 'add_to_cart' ? 'selected' : ''}>Add to Cart</option>
                                <option value="checkout" ${existingData.triggerEvent === 'checkout' ? 'selected' : ''}>Checkout</option>
                            </select>
                        </div>
                    `;
                }
                else if (stepType === 'action') {
                    return `
                        <div class="form-group mb-3">
                            <label class="form-label">
                                <i class="bi bi-envelope me-1"></i>Email Template
                            </label>
                            <select class="form-control" id="emailTemplate_${stepId}" onchange="updateVisualActionPreview('${stepId}')">
                                <option value="">Select template...</option>
                                ${emailTemplates.map(template => 
                                    `<option value="${template.id}" ${String(template.id) === String(existingData.templateId) ? 'selected' : ''}>
                                        ${template.name}
                                    </option>`
                                ).join('')}
                            </select>
                        </div>
                    `;
                }
                return '';
            }

            window.updateVisualDelayPreview = function(stepId) {
                const delaySelect = document.getElementById(`delayTime_${stepId}`);
                const selectedTime = emailSendingTimes.find(t => t.id == delaySelect.value);
                if (selectedTime) {
                    const step = document.querySelector(`[data-step-id="${stepId}"]`);
                    const preview = step.querySelector('.step-preview h6');
                    const preview_des = step.querySelector('.step-preview p');
                    preview.textContent = `${selectedTime.delay_time} ${selectedTime.time_type}${parseInt(selectedTime.delay_time) > 1 ? 's' : ''}`;
                    preview_des.textContent = `Wait ${selectedTime.delay_time} ${selectedTime.time_type}${parseInt(selectedTime.delay_time) > 1 ? 's' : ''} hour before next step`;
                }
            };

            window.updateVisualActionPreview = function(stepId) {
                const templateSelect = document.getElementById(`emailTemplate_${stepId}`);
                const selectedTemplate = emailTemplates.find(t => t.id == templateSelect.value);
                if (selectedTemplate) {
                    const step = document.querySelector(`[data-step-id="${stepId}"]`);
                    const preview = step.querySelector('.step-preview');
                    preview.innerHTML = `
                        <h6>${selectedTemplate.name}</h6>
                        <p>${selectedTemplate.subject}</p>
                        <div class="badge-status mt-2">
                            <span class="status-dot" style="background: #28a745;"></span>
                            <span>Ready to send</span>
                        </div>
                    `;
                }
            };

            // 4. Update the saveVisualStep function to store the values in data attributes
            window.saveVisualStep = function(stepId) {
                const step = document.querySelector(`[data-step-id="${stepId}"]`);
                if (!step) return;

                const stepType = step.dataset.stepType;

                if (stepType === 'delay') {
                    const delaySelect = document.getElementById(`delayTime_${stepId}`);
                    if (delaySelect && delaySelect.value) {
                        step.dataset.delayTimeId = delaySelect.value;
                        updateVisualDelayPreview(stepId);
                    }
                } else if (stepType === 'action') {
                    const templateSelect = document.getElementById(`emailTemplate_${stepId}`);
                    if (templateSelect && templateSelect.value) {
                        step.dataset.templateId = templateSelect.value;
                        updateVisualActionPreview(stepId);
                    }
                } else if (stepType === 'trigger') {
                    const triggerSelect = document.getElementById(`triggerEvent_${stepId}`);
                    if (triggerSelect && triggerSelect.value) {
                        step.dataset.triggerEvent = triggerSelect.value;
                        // Update trigger preview
                        const preview = step.querySelector('.step-preview');
                        preview.innerHTML = `
                            <h6>${formatSendingReason(triggerSelect.value)}</h6>
                            <p>Triggers when user ${triggerSelect.value === 'add_to_cart' ? 'adds item to cart' : triggerSelect.value === 'checkout' ? 'starts checkout process' : 'subscribes'}</p>
                        `;
                    }
                }

                console.log('Saving visual step:', stepId);
                showSuccessMessage('Step updated successfully!');
                closeVisualSidebar();
            };

            window.deleteVisualStep = function(stepId) {
                if (confirm('Are you sure you want to delete this step?')) {
                    const step = document.querySelector(`[data-step-id="${stepId}"]`);
                    step.style.transform = 'translateX(-100%)';
                    step.style.opacity = '0';
                    setTimeout(() => step.remove(), 300);
                    showSuccessMessage('Step deleted successfully!');
                }
            };

            window.closeVisualSidebar = function() {
                const sidebar = document.getElementById('visualSidebar');
                sidebar.classList.remove('open');
                document.querySelectorAll('.workflow-step').forEach(s => s.classList.remove('selected'));
            };

            function hideAddStepMenu() {
                const menu = document.getElementById('addStepMenu');
                menu.style.display = 'none';
                menu.classList.remove('show');
            }
            // Fix the saveVisualWorkflow function
            window.saveVisualWorkflow = async function() {
                console.log("Saving visual workflow...");
                
                const workflowData = {
                    name: document.getElementById('visualWorkflowName').value,
                    sending_reason: document.getElementById('visualSendingReason').value,
                    active: document.getElementById('visualWorkflowActive').checked,
                    is_visual: true,
                    steps: collectVisualSteps(),
                    workflow_data: {}
                };
                console.log(workflowData);

                if (!workflowData.name.trim()) {
                    showErrorMessage('Please enter a workflow name');
                    return;
                }

                try {
                    showLoading();

                    let url = API_URLS.createVisual;
                    let method = "POST";

                    if (currentEditingWorkflow) {
                        // Editing existing
                        url = API_URLS.updateVisual.replace("{id}", currentEditingWorkflow.id);
                        method = "PUT";
                    }

                    const response = await fetch(url, {
                        method: method,
                        headers: {
                            "Content-Type": "application/json",
                            "X-CSRFToken":'{{ csrf_token }}' // Optional if CSRF is enabled
                        },
                        body: JSON.stringify(workflowData)
                    });

                    const result = await response.json();

                    if (!response.ok) {
                        throw new Error(result.message || "Error saving workflow");
                    }

                    console.log("API Response:", result);

                    // Update local array for UI rendering
                    if (currentEditingWorkflow) {
                        const index = workflows.findIndex(w => w.id === currentEditingWorkflow.id);
                        if (index >= 0) {
                            workflows[index] = { ...workflows[index], ...workflowData, id: currentEditingWorkflow.id };
                        }
                    } else {
                        workflows.push({
                            id: result.data?.id || Date.now(),
                            ...workflowData,
                            created_at: new Date().toISOString()
                        });
                    }

                    // Properly close the modal
                    const modalElement = document.getElementById('visualWorkflowModal');
                    const modal = bootstrap.Modal.getInstance(modalElement);
                    
                    if (modal) {
                        modal.hide();
                    }
                    
                    // Clean up modal state
                    setTimeout(() => {
                        // Remove any remaining backdrops
                        document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
                        
                        // Reset body state
                        document.body.classList.remove('modal-open');
                        document.body.style.overflow = '';
                        document.body.style.paddingRight = '';
                        
                        // Close sidebar
                        closeVisualSidebar();
                        
                        // Reset modal classes
                        modalElement.classList.remove('show');
                        modalElement.style.display = 'none';
                        modalElement.setAttribute('aria-hidden', 'true');
                        modalElement.removeAttribute('aria-modal');
                        modalElement.removeAttribute('role');
                    }, 300);

                    renderWorkflows();
                    await loadWorkflows();
                    showSuccessMessage(currentEditingWorkflow ? 'Workflow updated successfully!' : 'Workflow created successfully!');

                } catch (error) {
                    console.error('Error saving visual workflow:', error);
                    showErrorMessage(error.message || 'Error saving workflow. Please try again.');
                } finally {
                    hideLoading();
                }
            };
    
          // 6. Update the collectVisualSteps function to read from data attributes
            function collectVisualSteps() {
                const steps = [];
                const stepElements = document.querySelectorAll('#visualWorkflowCanvas .workflow-step');
                
                stepElements.forEach((stepEl, index) => {
                    const stepType = stepEl.dataset.stepType;
                    const stepId = stepEl.dataset.stepId;
                    
                    let stepData = {};
                    
                    if (stepType === 'trigger') {
                        stepData = {
                            trigger_event: stepEl.dataset.triggerEvent || document.getElementById('visualSendingReason').value,
                            description: 'Triggers when user performs the specified action'
                        };
                    } else if (stepType === 'delay') {
                        stepData = {
                            delay_time_id: stepEl.dataset.delayTimeId || emailSendingTimes[0]?.id,
                            description: 'Wait before next step'
                        };
                    } else if (stepType === 'action') {
                        stepData = {
                            action_type: 'send_email',
                            email_template_id: stepEl.dataset.templateId || null,
                            send_condition: 'always'
                        };
                    }
                    
                    steps.push({
                        step_type: stepType,
                        step_order: index,
                        step_data: stepData
                    });
                });
                
                return steps;
            }

            // Edit existing workflow
            window.editWorkflow = async function(workflowId) {
                const workflow = workflows.find(w => w.id === workflowId);
                if (!workflow) return;

                currentEditingWorkflow = workflow;

                if (workflow.is_visual) {
                    // Open visual editor
                    document.getElementById('visualWorkflowModalLabel').innerHTML = '<i class="bi bi-diagram-3 me-2"></i>Edit Visual Workflow';
                    document.getElementById('visualWorkflowName').value = workflow.name;
                    document.getElementById('visualSendingReason').value = workflow.sending_reason;
                    document.getElementById('visualWorkflowActive').checked = workflow.active;
                    
                    // Load visual steps
                    loadVisualWorkflowSteps(workflow);
                    
                    const modal = new bootstrap.Modal(document.getElementById('visualWorkflowModal'));
                    modal.show();
                } else {
                    // Open legacy editor
                    document.getElementById('workflowModalLabel').innerHTML = '<i class="bi bi-list-ul me-2"></i>Edit Legacy Workflow';
                    document.getElementById('submitBtn').innerHTML = '<i class="bi bi-check-circle me-2"></i>Update Workflow';
                    
                    document.getElementById('name').value = workflow.name;
                    document.getElementById('sendingReason').value = workflow.sending_reason;
                    document.getElementById('delayTimeId').value = workflow.delay_time?.id || '';
                    document.getElementById('emailTemplateId').value = workflow.email_template?.id || '';
                    document.getElementById('active').checked = workflow.active;
                    
                    const modal = new bootstrap.Modal(document.getElementById('workflowModal'));
                    modal.show();
                }
            };

            function loadVisualWorkflowSteps(workflow) {
                const canvas = document.getElementById('visualWorkflowCanvas');
                canvas.innerHTML = '';
                
                if (workflow.steps && workflow.steps.length > 0) {
                    workflow.steps.forEach((step, index) => {
                        let stepHtml = '';
                        if (step.step_type === 'trigger') {
                            stepHtml = createTriggerStepHtml(step);
                        } else if (step.step_type === 'delay') {
                            stepHtml = createDelayStepHtml(`delay-${step.id}`, step);
                        } else if (step.step_type === 'action') {
                            stepHtml = createActionStepHtml(`action-${step.id}`, step);
                        }
                        canvas.insertAdjacentHTML('beforeend', stepHtml);
                    });
                } else {
                    resetVisualCanvas();
                    return;
                }
                
                // Add the "add step" button
                canvas.insertAdjacentHTML('beforeend', `
                    <div class="add-step-btn" onclick="showAddStepMenu(event)">
                        <i class="bi bi-plus"></i>
                    </div>
                `);
            }

            function createTriggerStepHtml(step) {
                return `
                    <div class="workflow-step fade-in" data-step-type="trigger" data-step-id="trigger-${step.id}">
                        <div class="step-header">
                            <div class="d-flex align-items-center">
                                <div class="step-icon step-trigger">
                                    <i class="bi bi-play-fill"></i>
                                </div>
                                <div>
                                    <h6 class="mb-1 text-dark">Trigger</h6>
                                    <small class="text-dark">When event occurs</small>
                                </div>
                            </div>
                        </div>
                        <div class="step-content">
                            <div class="step-preview">
                                <h6>${formatSendingReason(step.step_data.trigger_event || 'add_to_cart')}</h6>
                                <p>${step.step_data.description || 'Triggers when user performs action'}</p>
                            </div>
                        </div>
                        <div class="step-connector"></div>
                    </div>
                `;
            }

            // Delete workflow
            window.deleteWorkflow = async function(workflowId) {
                if (!confirm('Are you sure you want to delete this workflow? This action cannot be undone.')) return;

                try {
                    showLoading();

                    const url = API_URLS.deleteWorkflow.replace("{id}", workflowId);

                    const response = await fetch(url, {
                        method: "DELETE",
                        headers: {
                            "Content-Type": "application/json",
                            "X-CSRFToken": csrf_token // Remove if @csrf_exempt is used
                        }
                    });

                    const result = await response.json();

                    if (!response.ok || result.status !== "success") {
                        throw new Error(result.message || "Error deleting workflow");
                    }
                    // Refresh from DB so UI is always in sync
                    await loadWorkflows();

                    showSuccessMessage('Workflow deleted successfully!');

                } catch (error) {
                    console.error('Error deleting workflow:', error);
                    showErrorMessage(error.message || 'Error deleting workflow. Please try again.');
                } finally {
                    hideLoading();
                }
            };

            // Toast notification system
            function createToast(message, type = 'success') {
                const toastContainer = document.getElementById('toastContainer');
                const toastId = 'toast-' + Date.now();
                
                const toastHtml = `
                    <div class="toast toast-${type}" id="${toastId}" role="alert" aria-live="assertive" aria-atomic="true">
                        <div class="toast-header">
                            <i class="bi ${type === 'success' ? 'bi-check-circle-fill' : type === 'error' ? 'bi-exclamation-circle-fill' : 'bi-info-circle-fill'} me-2"></i>
                            <strong class="me-auto">${type === 'success' ? 'Success' : type === 'error' ? 'Error' : 'Info'}</strong>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast" aria-label="Close"></button>
                        </div>
                        <div class="toast-body">
                            ${message}
                        </div>
                    </div>
                `;
                
                toastContainer.insertAdjacentHTML('beforeend', toastHtml);                
                toastContainer.classList.remove('d-none');
                
                const toastElement = document.getElementById(toastId);
                const toast = new bootstrap.Toast(toastElement, {
                    autohide: true,
                    delay: type === 'error' ? 5000 : 3000
                });
                
                toast.show();
                
                // Remove toast element after it's hidden
                toastElement.addEventListener('hidden.bs.toast', () => {
                    toastElement.remove();
                });
            }

            function showSuccessMessage(message) {
                createToast(message, 'success');
            }

            function showErrorMessage(message) {
                createToast(message, 'error');
            }

            function showInfoMessage(message) {
                createToast(message, 'info');
            }

            // Setup event listeners
            function setupEventListeners() {
                // Close add step menu when clicking outside
                document.addEventListener('click', function(event) {
                    const menu = document.getElementById('addStepMenu');
                    if (menu.style.display !== 'none' && 
                        !menu.contains(event.target) && 
                        !event.target.closest('.add-step-btn')) {
                        hideAddStepMenu();
                    }
                });

                // Close sidebar when clicking outside
                document.addEventListener('click', function(event) {
                    const sidebar = document.getElementById('visualSidebar');
                    if (sidebar.classList.contains('open') && 
                        !sidebar.contains(event.target) && 
                        !event.target.closest('.workflow-step') &&
                        !event.target.closest('.step-actions')) {
                        closeVisualSidebar();
                    }
                });

                // Update trigger preview when sending reason changes in visual workflow
                document.getElementById('visualSendingReason').addEventListener('change', function() {
                    const triggerStep = document.querySelector('[data-step-type="trigger"]');
                    if (triggerStep) {
                        const preview = triggerStep.querySelector('.step-preview');
                        preview.innerHTML = `
                            <h6>${formatSendingReason(this.value)}</h6>
                            <p>Triggers when user ${this.value === 'add_to_cart' ? 'adds item to cart' : this.value === 'checkout' ? 'starts checkout process' : 'subscribes'}</p>
                        `;
                    }
                });

                // Handle modal events
                document.getElementById('visualWorkflowModal').addEventListener('hidden.bs.modal', function() {
                    closeVisualSidebar();
                    document.getElementById('visualWorkflowModalLabel').innerHTML = '<i class="bi bi-diagram-3 me-2"></i>Create Visual Workflow';
                });

                // Keyboard shortcuts
                document.addEventListener('keydown', function(event) {
                    // Escape key to close sidebar
                    if (event.key === 'Escape') {
                        const sidebar = document.getElementById('visualSidebar');
                        if (sidebar.classList.contains('open')) {
                            closeVisualSidebar();
                        }
                        hideAddStepMenu();
                    }
                    
                    // Ctrl/Cmd + S to save
                    if ((event.ctrlKey || event.metaKey) && event.key === 's') {
                        event.preventDefault();
                        const visualModal = document.getElementById('visualWorkflowModal');
                        
                        if (visualModal.classList.contains('show')) {
                            document.getElementById('saveVisualWorkflow').click();
                        } 
                    }
                });
            }
            document.getElementById('saveVisualWorkflow').addEventListener('click', saveVisualWorkflow);

            // Enhanced error handling
            window.addEventListener('error', function(event) {
                console.error('Global error:', event.error);
                showErrorMessage('An unexpected error occurred. Please refresh the page and try again.');
            });

            window.addEventListener('unhandledrejection', function(event) {
                console.error('Unhandled promise rejection:', event.reason);
                showErrorMessage('An unexpected error occurred. Please try again.');
            });

            // Initialize the application
            init().catch(error => {
                console.error('Failed to initialize application:', error);
                showErrorMessage('Failed to load the application. Please refresh the page.');
            });

        })();