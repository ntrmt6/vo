'use client';

import { useState, useEffect, useCallback } from 'react';
import CustomerCard from './CustomerCard';
import VoiceCommandEngine from './VoiceCommandEngine';
import { Customer } from '@/types';
import { getApiUrl } from '@/lib/config';

export default function Dashboard() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchCustomers = useCallback(async () => {
    try {
      const response = await fetch(getApiUrl('/store/api/customers'));
      const data = await response.json();

      if (data.success) {
        setCustomers(data.data);
      }
    } catch (error) {
      console.error('Error fetching customers:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleMarkPaid = async (customerId: string) => {
    setProcessingId(customerId);

    try {
      const response = await fetch(getApiUrl(`/store/api/customers/${customerId}`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark-paid' }),
      });

      const data = await response.json();

      if (data.success) {
        setCustomers(prev => prev.filter(c => c._id !== customerId));
      }
    } catch (error) {
      console.error('Error marking as paid:', error);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Voice Command Section */}
        <div className="lg:col-span-1">
          <div className="sticky top-24">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Voice Control</h2>
            <VoiceCommandEngine
              onCustomerUpdate={fetchCustomers}
              customers={customers}
            />
          </div>
        </div>

        {/* Customer Cards Section */}
        <div className="lg:col-span-2">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-semibold text-gray-800">
              Active Dues
              {customers.length > 0 && (
                <span className="ml-2 text-sm font-normal text-gray-500">
                  ({customers.length} customer{customers.length !== 1 ? 's' : ''})
                </span>
              )}
            </h2>
            <button
              onClick={fetchCustomers}
              className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="w-4 h-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
                />
              </svg>
              Refresh
            </button>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="bg-white/50 backdrop-blur-md rounded-xl p-5 animate-pulse"
                >
                  <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/4 mb-4"></div>
                  <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
                  <div className="h-10 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          ) : customers.length === 0 ? (
            <div className="bg-white/80 backdrop-blur-md shadow-lg rounded-xl p-12 text-center border border-white/20">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="w-8 h-8 text-green-600"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">
                All Clear!
              </h3>
              <p className="text-gray-500">
                No pending dues. Use voice commands to add new bills.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {customers.map((customer) => (
                <CustomerCard
                  key={customer._id}
                  customer={customer}
                  onMarkPaid={handleMarkPaid}
                  isLoading={processingId === customer._id}
                />
              ))}
            </div>
          )}

          {/* Total Summary */}
          {customers.length > 0 && (
            <div className="mt-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-blue-100 text-sm">Total Outstanding</p>
                  <p className="text-3xl font-bold">
                    ৳{customers.reduce((sum, c) => sum + c.totalDue, 0).toLocaleString('bn-BD')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-blue-100 text-sm">Active Customers</p>
                  <p className="text-3xl font-bold">{customers.length}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
