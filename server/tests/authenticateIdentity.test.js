jest.mock('jsonwebtoken',()=>({verify:jest.fn()}));
jest.mock('../models/User',()=>({findById:jest.fn()}));
const jwt=require('jsonwebtoken'), User=require('../models/User');
const {authenticate}=require('../middleware/auth');
describe('database-backed JWT identity',()=>{
  afterEach(()=>{jest.clearAllMocks();delete process.env.JWT_SECRET;});
  test('rejects anonymous requests',async()=>{const req={headers:{}},res={status:jest.fn().mockReturnThis(),json:jest.fn()},next=jest.fn();await authenticate(req,res,next);expect(res.status).toHaveBeenCalledWith(401);expect(next).not.toHaveBeenCalled();});
  test('reloads the role from MongoDB instead of trusting the JWT role claim',async()=>{
    process.env.JWT_SECRET='test-secret';jwt.verify.mockReturnValue({id:'user-1',role:'Admin'});
    const user={_id:'user-1',email:'client@example.test',role:'Client'};User.findById.mockReturnValue({select:jest.fn().mockResolvedValue(user)});
    const req={headers:{authorization:'Bearer token'}},res={status:jest.fn().mockReturnThis(),json:jest.fn()},next=jest.fn();
    await authenticate(req,res,next);expect(req.user).toBe(user);expect(req.user.role).toBe('Client');expect(next).toHaveBeenCalledTimes(1);
  });
});
