import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Customer from '@/lib/models/Customer';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();

    const { id } = params;
    const body = await request.json();
    const { action } = body;

    if (action === 'mark-paid') {
      const customer = await Customer.findById(id);

      if (!customer) {
        return NextResponse.json(
          { success: false, error: 'Customer not found' },
          { status: 404 }
        );
      }

      const previousDue = customer.totalDue;

      customer.history.push({
        amount: previousDue,
        note: 'Full payment received',
        type: 'payment',
        createdAt: new Date(),
      });
      customer.totalDue = 0;
      await customer.save();

      return NextResponse.json({
        success: true,
        data: customer,
        message: `${customer.name}'s bill of ৳${previousDue} is cleared`,
      });
    }

    return NextResponse.json(
      { success: false, error: 'Invalid action' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error updating customer:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update customer' },
      { status: 500 }
    );
  }
}
