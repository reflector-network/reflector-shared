/*eslint-disable no-undef */
const {StrKey} = require('@stellar/stellar-sdk')
const Config = require('../../../models/configs/config')
const {legacyConfig, daoContractRaw, oracleContractRaw} = require('../../constants')

const oracleId = Object.keys(legacyConfig.contracts)[0]
const daoId = StrKey.encodeContract(Buffer.alloc(32, 7))
const feeOracleId = StrKey.encodeContract(Buffer.alloc(32, 9))
const nodeKey = 'GDCOZYKHZXOJANHK3ASICJYEFGYUBSEP3YQKEXXLAGV3BBPLOFLGBAZX'
const infinity = JSON.parse('1e400')

/**
 * A config shaped like the production one: amounts as digit strings, thresholds as integers
 * @returns {object} raw config
 */
function productionShaped() {
    const raw = JSON.parse(JSON.stringify(legacyConfig))
    raw.contracts[daoId] = {
        ...daoContractRaw,
        contractId: daoId,
        initAmount: '1000000000',
        depositParams: {0: '10000000', 1: '50000000'}
    }
    raw.contracts[feeOracleId] = {
        ...oracleContractRaw,
        contractId: feeOracleId,
        assets: [{code: 'BTC', type: 2, threshold: 5}, {code: 'ETH', type: 2, threshold: 10}],
        feeConfig: {token: 'native', fee: '100'}
    }
    return raw
}

const withNode = domain => raw => {
    raw.nodes = {[nodeKey]: {pubkey: nodeKey, url: 'ws://127.0.0.1:30347', domain}}
}
const setOracle = (key, value) => raw => {
    raw.contracts[feeOracleId][key] = value
}
const setLegacyOracle = (key, value) => raw => {
    raw.contracts[oracleId][key] = value
}
const setAsset = (key, value) => raw => {
    raw.contracts[feeOracleId].assets[0][key] = value
}
const setDao = (key, value) => raw => {
    raw.contracts[daoId][key] = value
}
const setDeposit = value => raw => {
    raw.contracts[daoId].depositParams[1] = value
}
const setSubscriptions = (key, value) => raw => {
    raw.contracts[Object.keys(raw.contracts).find(k => raw.contracts[k].baseFee)][key] = value
}

describe('typed fields', () => {
    test('a production-shaped config keeps its v7.2.0 hash and stays valid', () => {
        const config = new Config(productionShaped())
        expect(config.issues).toBeUndefined()
        expect(config.getHash()).toBe('c4b8d8215417205b1da85dabd2a5f4ef9480f6bc249d3b7e23090831e41d8f3f')
    })

    test('the fixture is valid with a node and a network too', () => {
        const raw = productionShaped()
        withNode('node0.example.com')(raw)
        raw.network = 'Test SDF Network ; September 2015'
        expect(new Config(raw).issues).toBeUndefined()
    })

    const refused = [
        ['node domain an object', withNode({a: 1})],
        ['node domain an array', withNode(['x'])],
        ['node domain empty', withNode('')],
        ['node domain of 257 characters', withNode('a'.repeat(257))],
        ['asset threshold an object', setAsset('threshold', {x: 1})],
        ['asset threshold an array', setAsset('threshold', [5])],
        ['asset threshold negative', setAsset('threshold', -1)],
        ['asset threshold fractional', setAsset('threshold', 1.5)],
        ['asset threshold null', setAsset('threshold', null)],
        ['asset code a number', setAsset('code', 5)],
        ['asset code an object', setAsset('code', {})],
        ['fee Infinity', setOracle('fee', infinity)],
        ['period Infinity', setOracle('period', infinity)],
        ['baseFee Infinity', setSubscriptions('baseFee', infinity)],
        ['initAmount Infinity', setDao('initAmount', infinity)],
        ['startDate Infinity', setDao('startDate', infinity)],
        ['decimals Infinity', setOracle('decimals', infinity)],
        ['cacheSize Infinity', setOracle('cacheSize', infinity)],
        ['deposit Infinity', setDeposit(infinity)],
        ['config decimals Infinity', raw => {
            raw.decimals = infinity
        }],
        ['fee a numeric string', setOracle('fee', '100')],
        ['fee true', setOracle('fee', true)],
        ['fee an array', setOracle('fee', [5])],
        ['fee fractional', setOracle('fee', 0.5)],
        ['timeframe and period as strings', raw => {
            raw.contracts[oracleId].timeframe = '300000'
            raw.contracts[oracleId].period = '4'
        }],
        ['timeframe a string', setLegacyOracle('timeframe', '300000')],
        ['feeConfig.fee negative', setOracle('feeConfig', {token: 'native', fee: '-5'})],
        ['feeConfig.fee hexadecimal', setOracle('feeConfig', {token: 'native', fee: '0x10'})],
        ['feeConfig.fee with a space', setOracle('feeConfig', {token: 'native', fee: ' 100'})],
        ['deposit null', setDeposit(null)],
        ['deposit negative string', setDeposit('-1')],
        ['deposit fractional string', setDeposit('1.5')],
        ['network a number', raw => {
            raw.network = 5
        }],
        ['data source an object', setOracle('dataSource', {a: 1})]
    ]

    test.each(refused)('%s is refused', (name, mutate) => {
        const raw = productionShaped()
        mutate(raw)
        let config
        expect(() => {
            config = new Config(raw)
        }).not.toThrow()
        expect(config.isValid).toBe(false)
    })

    test.each([
        ['a deposit as a number', setDeposit(10000000)],
        ['initAmount as a number', setDao('initAmount', 1000000000)],
        ['threshold absent', setAsset('threshold', undefined)],
        ['threshold zero', setAsset('threshold', 0)]
    ])('%s is accepted', (name, mutate) => {
        const raw = productionShaped()
        mutate(raw)
        expect(new Config(raw).issues).toBeUndefined()
    })
})
