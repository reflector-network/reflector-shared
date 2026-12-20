const {StrKey} = require('@stellar/stellar-sdk')
const {sortObjectKeys} = require('../utils/serialization-helper')
const {isBoundedString} = require('./field-rules')

const urlRegex = /^(|ws:\/\/|wss:\/\/)[\w-.:]+$/

//the URL as a WebSocket client reads it: ws or wss, a host, and a port from 1 to 65535 (empty means the default)
function isValidUrl(url) {
    if (typeof url !== 'string' || !urlRegex.test(url))
        return false
    try {
        const parsed = new URL(url)
        if (parsed.protocol !== 'ws:' && parsed.protocol !== 'wss:')
            return false
        if (!parsed.hostname)
            return false
        if (parsed.port !== '') {
            const port = Number(parsed.port)
            if (!(port >= 1 && port <= 65535))
                return false
        }
        return true
    } catch (e) {
        return false
    }
}

module.exports = class Node {

    constructor(rawNode) {
        if (!rawNode)
            throw new Error('Node is undefined')
        const {pubkey, url, domain} = rawNode
        if (!pubkey || !StrKey.isValidEd25519PublicKey(pubkey))
            throw new Error('pubkey is undefined or invalid')
        if (!isValidUrl(url))
            throw new Error('url is undefined or invalid')
        if (!domain || !isBoundedString(domain))
            throw new Error('domain is undefined or invalid')
        this.pubkey = pubkey
        this.url = url
        this.domain = domain
    }

    /**
     * @type {string}
     */
    pubkey

    /**
     * @type {string}
     */
    url

    /**
     * @type {string}
     */
    domain

    toPlainObject() {
        return sortObjectKeys({
            pubkey: this.pubkey,
            url: this.url,
            domain: this.domain
        })
    }

    equals(other) {
        if (!(other instanceof Node))
            return false
        return this.pubkey === other.pubkey
            && this.url === other.url
            && this.domain === other.domain
    }
}