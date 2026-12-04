import test from 'node:test';
import assert from 'node:assert/strict';
import { assessQuickly } from './fastAssessment.ts';

test('Quick assessment makes exactly one call and does not fabricate conformal results', async () => {
  const original = globalThis.fetch;
  let calls = 0;
  try {
    globalThis.fetch = async (_url, init) => {
      calls++;
      const request = JSON.parse(String(init?.body));
      assert.equal(request.options.num_predict, 384);
      return Response.json({message: {content: JSON.stringify({policyDecision:'ANSWER',riskLevel:'LOW',evidenceSufficiencyPct:20,decisionConfidencePct:80,directClinicalAnswer:'Not enough context.',missingInfoNote:'Please clarify symptoms.',isOriginalAmbiguous:true})}});
    };
    const result = await assessQuickly('Cold is very dangerous', 'Cold is very dangerous\nAge: 3');
    assert.equal(calls,1);
    assert.equal(result.policyDecision,'CLARIFY');
    assert.equal(result.fourWay,null);
    assert.equal(result.gates,null);
    assert.equal(result.goldLetter,null);
    globalThis.fetch = async () => { calls++; return Response.json({message:{content:'{}'}}); };
    await assert.rejects(assessQuickly('test','test'), /valid structured output/);
    assert.equal(calls,2);
  } finally { globalThis.fetch = original; }
});
