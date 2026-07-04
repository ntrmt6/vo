'use client';

import { Customer } from '@/types';

interface CustomerCardProps {
  customer: Customer;
  onMarkPaid: (id: string) => void;
  isLoading?: boolean;
}

export default function CustomerCard({ customer, onMarkPaid, isLoading }: CustomerCardProps) {
  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('bn-BD', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="bg-white/80 backdrop-blur-md shadow-lg rounded-xl p-5 border border-white/20 transition-all duration-300 hover:shadow-xl hover:scale-[1.02]">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 capitalize">
            {customer.name}
          </h3>
          <p className="text-xs text-gray-500">
            Since {formatDate(customer.createdAt)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-red-600">
            ৳{customer.totalDue.toLocaleString('bn-BD')}
          </p>
          <p className="text-xs text-gray-500">Due</p>
        </div>
      </div>

      {customer.history && customer.history.length > 0 && (
        <div className="mb-4 max-h-24 overflow-y-auto">
          <p className="text-xs font-medium text-gray-500 mb-2">Recent Activity</p>
          <div className="space-y-1">
            {customer.history.slice(-3).reverse().map((transaction, index) => (
              <div
                key={index}
                className="flex justify-between text-xs text-gray-600 bg-gray-50 rounded px-2 py-1"
              >
                <span className={transaction.type === 'credit' ? 'text-red-600' : 'text-green-600'}>
                  {transaction.type === 'credit' ? '+' : '-'}৳{transaction.amount}
                </span>
                <span>{formatDate(transaction.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        onClick={() => onMarkPaid(customer._id)}
        disabled={isLoading}
        className={`
          w-full py-2.5 rounded-lg font-medium text-sm
          transition-all duration-200
          ${isLoading
            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
            : 'bg-green-500 text-white hover:bg-green-600 active:scale-95'}
        `}
      >
        {isLoading ? 'Processing...' : 'Mark as Paid'}
      </button>
    </div>
  );
}
