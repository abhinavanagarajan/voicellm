import { NextResponse } from 'next/server';
import { getAppointments } from '@/lib/db';

export async function GET() {
    try {
        const appointments = getAppointments();
        return NextResponse.json({ appointments: appointments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) });
    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json({ error: 'Failed to fetch appointments' }, { status: 500 });
    }
}
