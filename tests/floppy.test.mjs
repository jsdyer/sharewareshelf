import test from 'node:test'
import assert from 'node:assert/strict'
import {boundaries,diskBytes,distribution,coverage} from '../web/model.mjs'

test('Last data sector belongs to the disk, next byte needs a new one',()=>{
 assert.equal(diskBytes,1457664)
 const rows=[1,0,-1,30].map(n=>({file:['demo',diskBytes+n]}))
 rows.push({})
 assert.deepEqual(boundaries(rows,diskBytes),{below:rows[1],above:rows[0]})
 assert.equal(distribution(rows).count(diskBytes),2)
 assert.deepEqual(coverage(rows,'fit',diskBytes),[rows[1],rows[2]])
 assert.deepEqual(coverage(rows,'long',diskBytes),[rows[0],rows[3]])
 assert.deepEqual(boundaries([{}],diskBytes),{below:null,above:null})
 assert.equal(boundaries(rows,2*diskBytes).above,null)
})
