function buildWarehouseStockUpdateFilter({warehouseId,scope,currentUsedCapacity,nextUsedCapacity}) {
  const filter={
    _id:warehouseId,
    ...scope,
    totalCapacity:{$gte:nextUsedCapacity},
  };

  if(currentUsedCapacity===undefined||currentUsedCapacity===null) {
    filter.$or=[{usedCapacity:{$exists:false}},{usedCapacity:null}];
  } else {
    filter.usedCapacity=currentUsedCapacity;
  }
  return filter;
}

module.exports={buildWarehouseStockUpdateFilter};
