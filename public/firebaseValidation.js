// ==================== FIREBASE VALIDATION FUNCTIONS ====================

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} - True if valid email format
 */
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {object} - Validation result with isValid and message
 */
function validatePassword(password) {
    const result = {
        isValid: true,
        message: [],
        strength: 'weak'
    };

    if (password.length < 8) {
        result.isValid = false;
        result.message.push("Password must be at least 8 characters long");
    }

    if (!/[A-Z]/.test(password)) {
        result.isValid = false;
        result.message.push("Password must contain at least one uppercase letter");
    }

    if (!/[a-z]/.test(password)) {
        result.isValid = false;
        result.message.push("Password must contain at least one lowercase letter");
    }

    if (!/[0-9]/.test(password)) {
        result.isValid = false;
        result.message.push("Password must contain at least one number");
    }

    if (!/[!@#$%^&*]/.test(password)) {
        result.isValid = false;
        result.message.push("Password must contain at least one special character (!@#$%^&*)");
    }

    // Calculate strength
    if (result.isValid) {
        if (password.length >= 12 && /[!@#$%^&*]/.test(password)) {
            result.strength = 'strong';
        } else {
            result.strength = 'medium';
        }
    }

    return result;
}

/**
 * Validate phone number format (Indian format)
 * @param {string} phone - Phone number to validate
 * @returns {boolean} - True if valid phone format
 */
function validatePhoneNumber(phone) {
    const phoneRegex = /^[6-9]\d{9}$/; // Indian phone numbers
    return phoneRegex.test(phone.replace(/\s|-|\+91/g, ''));
}

/**
 * Validate farmer registration data
 * @param {object} formData - Form data object
 * @returns {object} - Validation result with isValid and errors
 */
function validateFarmerRegistration(formData) {
    const errors = {};
    const result = {
        isValid: true,
        errors: errors
    };

    // Validate name
    if (!formData.name || formData.name.trim().length < 2) {
        errors.name = "Full name is required (minimum 2 characters)";
        result.isValid = false;
    }

    // Validate email
    if (!formData.email || !validateEmail(formData.email)) {
        errors.email = "Valid email address is required";
        result.isValid = false;
    }

    // Validate password
    if (!formData.password) {
        errors.password = "Password is required";
        result.isValid = false;
    } else {
        const passwordValidation = validatePassword(formData.password);
        if (!passwordValidation.isValid) {
            errors.password = passwordValidation.message.join("; ");
            result.isValid = false;
        }
    }

    // Validate phone
    if (!formData.phone || !validatePhoneNumber(formData.phone)) {
        errors.phone = "Valid 10-digit phone number is required";
        result.isValid = false;
    }

    // Validate farmer type
    if (!formData.farmerType || !['individual', 'cooperative', 'enterprise'].includes(formData.farmerType)) {
        errors.farmerType = "Valid farmer type is required";
        result.isValid = false;
    }

    // Validate state
    if (!formData.state || formData.state.trim().length < 2) {
        errors.state = "State is required";
        result.isValid = false;
    }

    // Validate land area (if provided)
    if (formData.landArea && (isNaN(formData.landArea) || formData.landArea <= 0)) {
        errors.landArea = "Land area must be a positive number";
        result.isValid = false;
    }

    return result;
}

/**
 * Validate buyer registration data
 * @param {object} formData - Form data object
 * @returns {object} - Validation result with isValid and errors
 */
function validateBuyerRegistration(formData) {
    const errors = {};
    const result = {
        isValid: true,
        errors: errors
    };

    // Validate name
    if (!formData.name || formData.name.trim().length < 2) {
        errors.name = "Full name is required (minimum 2 characters)";
        result.isValid = false;
    }

    // Validate email
    if (!formData.email || !validateEmail(formData.email)) {
        errors.email = "Valid email address is required";
        result.isValid = false;
    }

    // Validate password
    if (!formData.password) {
        errors.password = "Password is required";
        result.isValid = false;
    } else {
        const passwordValidation = validatePassword(formData.password);
        if (!passwordValidation.isValid) {
            errors.password = passwordValidation.message.join("; ");
            result.isValid = false;
        }
    }

    // Validate phone
    if (!formData.phone || !validatePhoneNumber(formData.phone)) {
        errors.phone = "Valid 10-digit phone number is required";
        result.isValid = false;
    }

    // Validate business type
    if (!formData.businessType || formData.businessType.trim().length < 2) {
        errors.businessType = "Business type is required";
        result.isValid = false;
    }

    // Validate city
    if (!formData.city || formData.city.trim().length < 2) {
        errors.city = "City is required";
        result.isValid = false;
    }

    return result;
}

/**
 * Validate product listing data
 * @param {object} productData - Product data object
 * @returns {object} - Validation result with isValid and errors
 */
function validateProductListing(productData) {
    const errors = {};
    const result = {
        isValid: true,
        errors: errors
    };

    // Validate product name
    if (!productData.name || productData.name.trim().length < 3) {
        errors.name = "Product name is required (minimum 3 characters)";
        result.isValid = false;
    }

    // Validate category
    if (!productData.category || productData.category.trim().length < 2) {
        errors.category = "Product category is required";
        result.isValid = false;
    }

    // Validate price
    if (!productData.price || isNaN(productData.price) || productData.price <= 0) {
        errors.price = "Valid price is required (greater than 0)";
        result.isValid = false;
    }

    // Validate quantity
    if (!productData.quantity || isNaN(productData.quantity) || productData.quantity <= 0) {
        errors.quantity = "Valid quantity is required (greater than 0)";
        result.isValid = false;
    }

    // Validate description
    if (!productData.description || productData.description.trim().length < 10) {
        errors.description = "Product description is required (minimum 10 characters)";
        result.isValid = false;
    }

    // Validate unit
    if (!productData.unit || productData.unit.trim().length < 1) {
        errors.unit = "Unit of measurement is required";
        result.isValid = false;
    }

    return result;
}

/**
 * Validate cart item before adding
 * @param {object} cartItem - Cart item object
 * @returns {object} - Validation result with isValid and message
 */
function validateCartItem(cartItem) {
    const result = {
        isValid: true,
        message: ""
    };

    if (!cartItem.productId) {
        result.isValid = false;
        result.message = "Product ID is required";
        return result;
    }

    if (!cartItem.quantity || cartItem.quantity <= 0) {
        result.isValid = false;
        result.message = "Quantity must be greater than 0";
        return result;
    }

    if (!cartItem.price || cartItem.price <= 0) {
        result.isValid = false;
        result.message = "Valid price is required";
        return result;
    }

    if (!cartItem.farmerId) {
        result.isValid = false;
        result.message = "Farmer ID is required";
        return result;
    }

    return result;
}

/**
 * Validate order data
 * @param {object} orderData - Order data object
 * @returns {object} - Validation result with isValid and errors
 */
function validateOrder(orderData) {
    const errors = {};
    const result = {
        isValid: true,
        errors: errors
    };

    // Validate cart items
    if (!orderData.items || orderData.items.length === 0) {
        errors.items = "Cart cannot be empty";
        result.isValid = false;
    }

    // Validate delivery address
    if (!orderData.deliveryAddress || orderData.deliveryAddress.trim().length < 5) {
        errors.deliveryAddress = "Valid delivery address is required";
        result.isValid = false;
    }

    // Validate total amount
    if (!orderData.totalAmount || orderData.totalAmount <= 0) {
        errors.totalAmount = "Valid total amount is required";
        result.isValid = false;
    }

    // Validate payment method
    if (!orderData.paymentMethod || !['Online', 'Cash on Delivery', 'Bank Transfer'].includes(orderData.paymentMethod)) {
        errors.paymentMethod = "Valid payment method is required";
        result.isValid = false;
    }

    return result;
}

/**
 * Sanitize user input to prevent XSS
 * @param {string} input - User input string
 * @returns {string} - Sanitized string
 */
function sanitizeInput(input) {
    if (typeof input !== 'string') {
        return input;
    }

    const div = document.createElement('div');
    div.textContent = input;
    return div.innerHTML;
}

/**
 * Format phone number with country code
 * @param {string} phone - Phone number
 * @returns {string} - Formatted phone number (+91xxxxxxxxxx)
 */
function formatPhoneNumber(phone) {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10) {
        return '+91' + cleaned;
    }
    return phone;
}

// Export for use in other modules (if using modules)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        validateEmail,
        validatePassword,
        validatePhoneNumber,
        validateFarmerRegistration,
        validateBuyerRegistration,
        validateProductListing,
        validateCartItem,
        validateOrder,
        sanitizeInput,
        formatPhoneNumber
    };
}
