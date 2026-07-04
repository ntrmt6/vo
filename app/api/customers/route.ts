import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Customer from '@/lib/models/Customer';

export async function GET() {
  try {
    await connectDB();

    const customers = await Customer.find({ totalDue: { $gt: 0 } })
      .sort({ updatedAt: -1 })
      .lean();

    return NextResponse.json({ success: true, data: customers });
  } catch (error) {
    console.error('Error fetching customers:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch customers' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { name, amount, note } = body;

    if (!name || typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json(
        { success: false, error: 'Valid name and positive amount are required' },
        { status: 400 }
      );
    }

    const normalizedName = name.trim().toLowerCase();

    let customer = await Customer.findOne({
      name: { $regex: new RegExp(`^${normalizedName}$`, 'i') },
    });

    if (customer) {
      customer.totalDue += amount;
      customer.history.push({
        amount,
        note: note || undefined,
        type: 'credit',
        createdAt: new Date(),
      });
      await customer.save();
    } else {
      customer = await Customer.create({
        name: name.trim(),
        totalDue: amount,
        history: [
          {
            amount,
            note: note || undefined,
            type: 'credit',
            createdAt: new Date(),
          },
        ],
      });
    }

    return NextResponse.json({
      success: true,
      data: customer,
      message: `Added ৳${amount} to ${customer.name}'s account`,
    });
  } catch (error) {
    console.error('Error adding bill:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to add bill' },
      { status: 500 }
    );
  }
}
