const maxTextLength = 256

/**
 * @param {*} value - value to check
 * @returns {boolean} true for a string of 1 to 256 characters
 */
function isBoundedString(value) {
    return typeof value === 'string' && value.length >= 1 && value.length <= maxTextLength
}

/**
 * @param {*} value - value to check
 * @returns {boolean} true for a safe integer that is not negative
 */
function isNonNegativeInteger(value) {
    return Number.isSafeInteger(value) && value >= 0
}

/**
 * @param {*} value - value to check
 * @returns {boolean} true for a safe integer above zero
 */
function isPositiveInteger(value) {
    return Number.isSafeInteger(value) && value > 0
}

/**
 * @param {*} value - value to check
 * @returns {boolean} true for a string of 1 to 39 digits
 */
function isDigitString(value) {
    return typeof value === 'string' && /^\d{1,39}$/.test(value)
}

/**
 * Amounts are stored as digit strings or as safe integers
 * @param {*} value - value to check
 * @returns {boolean} true for a digit string or a non-negative safe integer
 */
function isAmount(value) {
    return isDigitString(value) || isNonNegativeInteger(value)
}

module.exports = {isBoundedString, isNonNegativeInteger, isPositiveInteger, isDigitString, isAmount}
