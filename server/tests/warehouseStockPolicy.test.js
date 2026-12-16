const {buildWarehouseStockUpdateFilter}=require('../utils/warehouseStockPolicy');

describe('warehouse stock optimistic concurrency policy',()=>{
  const warehouseId='65f000000000000000000001';

  test('matches the previously read stock value and enforces capacity atomically',()=>{
    expect(buildWarehouseStockUpdateFilter({
      warehouseId,
      scope:{manager:'65f000000000000000000002'},
      currentUsedCapacity:40,
      nextUsedCapacity:65,
    })).toEqual({
      _id:warehouseId,
      manager:'65f000000000000000000002',
      usedCapacity:40,
      totalCapacity:{$gte:65},
    });
  });

  test('handles legacy records with missing stock values safely',()=>{
    expect(buildWarehouseStockUpdateFilter({
      warehouseId,
      scope:{},
      currentUsedCapacity:undefined,
      nextUsedCapacity:10,
    })).toEqual({
      _id:warehouseId,
      totalCapacity:{$gte:10},
      $or:[{usedCapacity:{$exists:false}},{usedCapacity:null}],
    });
  });

  test('handles explicit null stock values safely',()=>{
    expect(buildWarehouseStockUpdateFilter({
      warehouseId,
      scope:{},
      currentUsedCapacity:null,
      nextUsedCapacity:0,
    }).$or).toEqual([{usedCapacity:{$exists:false}},{usedCapacity:null}]);
  });

  test('keeps warehouse manager scope in the atomic update predicate',()=>{
    const filter=buildWarehouseStockUpdateFilter({
      warehouseId,
      scope:{manager:'65f000000000000000000002'},
      currentUsedCapacity:12,
      nextUsedCapacity:15,
    });
    expect(filter.manager).toBe('65f000000000000000000002');
  });
});
