import React, { useState } from 'react';
import { Car, Plus, Trash2, CheckCircle2, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';

export const VehiclesPage: React.FC = () => {
  const { vehicles, refreshVehicles } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [vehicleType, setVehicleType] = useState('sedan');
  const [regNumber, setRegNumber] = useState('');
  const [brand, setBrand] = useState('Tata');
  const [model, setModel] = useState('Nexon');
  const [color, setColor] = useState('White');
  const [error, setError] = useState('');

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/vehicles', {
        vehicleType,
        registrationNumber: regNumber.toUpperCase().replace(/[\s-]/g, ''),
        brand: brand.trim(),
        model: model.trim(),
        color: color.trim(),
      });
      setModalOpen(false);
      setRegNumber('');
      refreshVehicles();
    } catch (err: any) {
      const msg =
        err.errors?.length > 0 ? err.errors.map((x: any) => x.message).join('. ') : err.message;
      setError(msg || 'Failed to add vehicle');
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      await api.post(`/vehicles/${id}/set-default`);
      refreshVehicles();
    } catch (err: any) {
      alert('Failed to set default vehicle');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to remove this vehicle?')) return;
    try {
      await api.delete(`/vehicles/${id}`);
      refreshVehicles();
    } catch (err: any) {
      alert('Failed to delete vehicle');
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex justify-between items-center pb-6 border-b border-gray-200">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900 tracking-tight">
              My Registered Vehicles
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Add your cars and two-wheelers for one-click QR pass validation and gate entry.
            </p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Vehicle</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {vehicles.length === 0 ? (
            <div className="col-span-2 bg-white rounded-3xl p-8 text-center border border-gray-100 space-y-2">
              <Car className="w-10 h-10 text-gray-300 mx-auto" />
              <h3 className="text-sm font-bold text-charcoal-900">No vehicles registered</h3>
              <p className="text-xs text-gray-500">Add your vehicle registration number to easily book parking.</p>
            </div>
          ) : (
            vehicles.map((v) => (
              <div
                key={v._id}
                className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
                      {v.vehicleType.replace('_', ' ')}
                    </span>
                    {v.isDefault && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center space-x-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Default</span>
                      </span>
                    )}
                  </div>
                  <h3 className="font-mono font-extrabold text-lg text-charcoal-900 mt-2">
                    {v.registrationNumber}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {v.brand} {v.model} • {v.color}
                  </p>
                </div>

                <div className="pt-3 border-t border-gray-50 flex items-center justify-between text-xs">
                  {!v.isDefault ? (
                    <button
                      onClick={() => handleSetDefault(v._id)}
                      className="text-emerald-600 hover:text-emerald-700 font-bold"
                    >
                      Set as default
                    </button>
                  ) : (
                    <span className="text-gray-400">Primary Vehicle</span>
                  )}
                  <button
                    onClick={() => handleDelete(v._id)}
                    className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <h3 className="font-extrabold text-charcoal-900 text-base">Add New Vehicle</h3>
              <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>

            {error && <div className="p-2.5 bg-red-50 text-red-700 rounded-xl text-xs">{error}</div>}

            <form onSubmit={handleAddVehicle} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-gray-700 mb-1">Registration Number</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. KA01AB1234 or KA-01-AB-1234"
                  value={regNumber}
                  onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs font-mono uppercase focus:outline-none"
                />
                <span className="text-[10px] text-gray-400 mt-1 block">
                  Supports standard Indian plates (KA01AB1234) and BH series (22BH1234AA).
                </span>
              </div>

              <div>
                <label className="block text-gray-700 mb-1">Vehicle Type</label>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                >
                  <option value="sedan">Sedan</option>
                  <option value="hatchback">Hatchback</option>
                  <option value="suv">SUV / MUV</option>
                  <option value="ev_car">Electric Car (EV)</option>
                  <option value="two_wheeler">Two Wheeler / Scooter</option>
                  <option value="ev_two_wheeler">Electric Two Wheeler</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 mb-1">Brand / Make</label>
                  <input
                    type="text"
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 mb-1">Model</label>
                  <input
                    type="text"
                    required
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 mb-1">Color</label>
                <input
                  type="text"
                  required
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 text-xs focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors"
              >
                Save Vehicle
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
