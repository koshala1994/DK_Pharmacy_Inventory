<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DistOrder extends Model
{
    protected $guarded = [];

    protected $casts = [
        'subtotal' => 'decimal:2',
        'discount_total' => 'decimal:2',
        'total' => 'decimal:2',
        'collected_amount' => 'decimal:2',
        'delivery_date' => 'date:Y-m-d',
    ];

    public function items() { return $this->hasMany(DistOrderItem::class); }
    public function dispatchItems() { return $this->hasMany(DistDispatchItem::class); }
    public function customer() { return $this->belongsTo(Customer::class)->withTrashed(); }
    public function route() { return $this->belongsTo(DistRoute::class, 'route_id'); }
    public function vehicle() { return $this->belongsTo(DistVehicle::class, 'vehicle_id'); }
    public function branch() { return $this->belongsTo(Branch::class); }
    public function creator() { return $this->belongsTo(User::class, 'created_by'); }
}