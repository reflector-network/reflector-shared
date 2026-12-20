const {StrKey} = require('@stellar/stellar-sdk')
const {sortObjectKeys} = require('../../utils/serialization-helper')
const IssuesContainer = require('../issues-container')
const {isPositiveInteger} = require('../field-rules')
const ContractConfigBase = require('./contract-config-base')

module.exports = class SubscriptionsConfig extends ContractConfigBase {
    constructor(raw) {
        super(raw)
        this.baseFee = !(raw.baseFee && !isNaN(raw.baseFee) && raw.baseFee > 0 && isPositiveInteger(raw.baseFee)) ? this.__addIssue(`baseFee: ${IssuesContainer.invalidOrNotDefined}`) : raw.baseFee
        this.token = !(raw.token && StrKey.isValidContract(raw.token)) ? this.__addIssue(`token: ${IssuesContainer.invalidOrNotDefined}`) : raw.token
    }

    /**
     * @type {number}
     */
    baseFee

    /**
     * @type {string}
     */
    token

    toPlainObject(asLegacy = true) {
        return sortObjectKeys({
            ...super.toPlainObject(asLegacy),
            ...{
                baseFee: this.baseFee,
                token: this.token
            }
        })
    }

    equals(other) {
        return super.equals(other)
            && this.baseFee === other.baseFee
            && this.token === other.token
    }
}