document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('multiStepForm');
    const steps = form.querySelectorAll('.form-step');
    const progressSteps = form.querySelectorAll('.progress-bar .step');
    const nextButtons = form.querySelectorAll('.btn-next');
    const prevButtons = form.querySelectorAll('.btn-prev');

    let currentStep = 0;

    function validateStep(stepElement) {
        let isValid = true;
        const inputs = stepElement.querySelectorAll('input[required]');

        inputs.forEach(input => {
            input.classList.remove('is-invalid');
            
            if (input.hasAttribute('pattern')) {
                const pattern = new RegExp(input.getAttribute('pattern'));
                if (!pattern.test(input.value)) {
                    input.classList.add('is-invalid');
                    isValid = false;
                }
            }

            if (!input.value.trim()) {
                input.classList.add('is-invalid');
                isValid = false;
            }
        });

        return isValid;
    }

    function updateSteps(newStepIndex) {
        steps.forEach((step) => {
            step.classList.remove('active');
        });
        
        steps[newStepIndex].classList.add('active');
        currentStep = newStepIndex;

        progressSteps.forEach((step, index) => {
            step.classList.remove('active');

            if (index <= newStepIndex) {
                step.classList.add('active');
            }
        });

        prevButtons[0].disabled = currentStep === 0;
    }

    nextButtons.forEach((button) => {
        button.addEventListener('click', () => {
            const currentStepElement = steps[currentStep];

            if (validateStep(currentStepElement)) {
                if (currentStep < steps.length - 1) {
                    updateSteps(currentStep + 1);
                }
            } else {
                alert('Proszę wypełnić poprawnie wszystkie wymagane pola!');
            }
        });
    });

    prevButtons.forEach((button) => {
        button.addEventListener('click', () => {
            if (currentStep > 0) {
                updateSteps(currentStep - 1);
            }
        });
    });

    form.addEventListener('submit', (e) => {
        const lastStepElement = steps[steps.length - 1];

        if (!validateStep(lastStepElement)) {
            e.preventDefault();
            alert('Proszę wypełnić poprawnie wszystkie pola przed wysłaniem!');
        } else {
            alert('Formularz został pomyślnie wysłany!');
        }
    });

    updateSteps(0);
});