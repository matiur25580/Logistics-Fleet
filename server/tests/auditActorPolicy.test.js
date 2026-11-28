const { getAuthenticatedAuditActor } = require('../utils/auditActorPolicy');
describe('audit actor attribution',()=>{
  test('uses the authenticated database identity',()=>expect(getAuthenticatedAuditActor({email:'verified@example.com',role:'Driver'})).toEqual({actor:'verified@example.com',role:'Driver'}));
  test('never accepts request identity when there is no authenticated user',()=>expect(getAuthenticatedAuditActor(undefined)).toEqual({actor:'system',role:'-'}));
});
