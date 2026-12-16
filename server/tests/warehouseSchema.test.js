const Warehouse=require('../models/Warehouse');

describe('warehouse schema integrity',()=>{
  const validWarehouse=()=>new Warehouse({
    name:'  North Hub  ',
    location:'  Kolkata  ',
    totalCapacity:100,
    usedCapacity:40,
  });

  test('trims names and locations before persistence',()=>{
    const warehouse=validWarehouse();
    expect(warehouse.validateSync()).toBeUndefined();
    expect(warehouse.name).toBe('North Hub');
    expect(warehouse.location).toBe('Kolkata');
  });

  test('requires a non-empty warehouse name',()=>{
    const warehouse=validWarehouse();
    warehouse.name='   ';
    expect(warehouse.validateSync().errors.name).toBeDefined();
  });

  test.each([0,-1,NaN,Infinity])('rejects invalid total capacity: %s',(capacity)=>{
    const warehouse=validWarehouse();
    warehouse.totalCapacity=capacity;
    expect(warehouse.validateSync().errors.totalCapacity).toBeDefined();
  });

  test.each([-1,NaN,Infinity])('rejects invalid used capacity: %s',(capacity)=>{
    const warehouse=validWarehouse();
    warehouse.usedCapacity=capacity;
    expect(warehouse.validateSync().errors.usedCapacity).toBeDefined();
  });

  test('rejects used capacity greater than total capacity',()=>{
    const warehouse=validWarehouse();
    warehouse.usedCapacity=101;
    expect(warehouse.validateSync().errors.usedCapacity).toBeDefined();
  });

  test('defaults used capacity to zero',()=>{
    const warehouse=new Warehouse({name:'South Hub',totalCapacity:10});
    expect(warehouse.validateSync()).toBeUndefined();
    expect(warehouse.usedCapacity).toBe(0);
  });
});
