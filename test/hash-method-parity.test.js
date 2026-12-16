/*eslint-disable no-undef */
const crypto = require('crypto')
const {StrKey} = require('@stellar/stellar-sdk')
const Config = require('../models/configs/config')
const {
    legacyConfig,
    oracleContractRaw,
    oracleBeamContractRaw,
    subscriptionsContractRaw,
    daoContractRaw
} = require('./constants')

//An independent copy of the method the admin dashboard computes the config hash and the signature payload with: keys
//sorted at every level, JSON, the UTF-8 bytes, SHA-256; the payload has the public key and a colon in front
function sortKeys(value) {
    if (!value || typeof value !== 'object')
        return value
    if (Array.isArray(value))
        return value.map(sortKeys)
    const sorted = {}
    for (const key of Object.keys(value).sort()) {
        sorted[key] = sortKeys(value[key])
    }
    return sorted
}

function sha256(text) {
    return crypto.createHash('sha256').update(Buffer.from(text, 'utf8')).digest('hex')
}

function referenceConfigHash(plain) {
    return sha256(JSON.stringify(sortKeys(plain)))
}

function referencePayloadHash(plain, pubkey, nonce, rejected) {
    const data = {...plain, nonce}
    if (rejected)
        data.rejected = true
    return sha256(pubkey + ':' + JSON.stringify(sortKeys(data)))
}

//every contract type, each under its own id, and a node domain outside ASCII
function everyTypeConfig() {
    const contracts = [oracleContractRaw, oracleBeamContractRaw, subscriptionsContractRaw, daoContractRaw]
        .map((raw, i) => ({...raw, contractId: StrKey.encodeContract(Buffer.alloc(32, i + 1))}))
    const nodes = JSON.parse(JSON.stringify(legacyConfig.nodes))
    const [firstKey] = Object.keys(nodes)
    nodes[firstKey].domain = 'nœud-0.example'
    return {
        ...legacyConfig,
        nodes,
        contracts: Object.fromEntries(contracts.map(contract => [contract.contractId, contract])),
        wasmHash: {
            oracle: {type: 'oracle', hash: legacyConfig.wasmHash},
            oracle_beam: {type: 'oracle_beam', hash: 'a'.repeat(64)}
        }
    }
}

const configs = {
    'the legacy config': legacyConfig,
    'a config with every contract type': everyTypeConfig()
}
const pubkey = Object.keys(legacyConfig.nodes)[1]
const nonce = 1765880000000

describe('the config hash and the signature payload follow the method the admin dashboard uses', () => {
    test('the config with every contract type is valid and holds each type', () => {
        const config = new Config(configs['a config with every contract type'])
        expect(config.issuesString).toBe('')
        expect([...config.contracts.values()].map(contract => contract.type).sort()).toEqual(['dao', 'oracle', 'oracle_beam', 'subscriptions'])
    })

    test.each(Object.keys(configs))('%s: getHash is SHA-256 over the sorted JSON of the plain config, also of the config as sent', name => {
        const config = new Config(configs[name])
        expect(config.getHash()).toBe(referenceConfigHash(config.toPlainObject()))
        expect(config.getHash()).toBe(referenceConfigHash(configs[name]))
    })

    test.each(Object.keys(configs))('%s: getSignaturePayloadHash is SHA-256 over the public key, a colon and the sorted JSON with the nonce', name => {
        const config = new Config(configs[name])
        const plain = config.toPlainObject()
        expect(config.getSignaturePayloadHash(pubkey, nonce, false)).toBe(referencePayloadHash(plain, pubkey, nonce, false))
        expect(config.getSignaturePayloadHash(pubkey, nonce)).toBe(referencePayloadHash(plain, pubkey, nonce, false))
        expect(config.getSignaturePayloadHash(pubkey, nonce, true)).toBe(referencePayloadHash(plain, pubkey, nonce, true))
    })

    test('the nonce is added, and rejected: true is added only for a rejection', () => {
        const config = new Config(legacyConfig)
        const plain = config.toPlainObject()
        const approvalText = pubkey + ':' + JSON.stringify(sortKeys({...plain, nonce}))
        const rejectionText = pubkey + ':' + JSON.stringify(sortKeys({...plain, nonce, rejected: true}))
        expect(approvalText).toContain(`"nonce":${nonce}`)
        expect(approvalText).not.toContain('"rejected"')
        expect(rejectionText).toContain('"rejected":true')
        expect(config.getSignaturePayloadHash(pubkey, nonce, false)).toBe(sha256(approvalText))
        expect(config.getSignaturePayloadHash(pubkey, nonce, true)).toBe(sha256(rejectionText))
        expect(config.getSignaturePayloadHash(pubkey, nonce + 1, false)).not.toBe(sha256(approvalText))
    })
})
