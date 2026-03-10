import React from 'react';
import fs from 'fs';
import path from 'path';
import { VoiceAgent } from '@/components/VoiceAgent';
import { getAppointments, Appointment } from '@/lib/db';
import {
  Users,
  Calendar,
  Activity,
  MessageCircle,
  Clock,
  ChevronRight,
  Hospital,
  AlertCircle
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  const instructions = fs.readFileSync(path.join(process.cwd(), 'src/lib/agent-instructions.md'), 'utf-8');
  const appointments: Appointment[] = getAppointments();

  return (
    <main className="min-h-screen p-8 max-w-7xl mx-auto">
      {/* Header */}
      <header className="flex justify-between items-center mb-12">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-xl shadow-blue-600/20">
            <Hospital size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight glow-text">Lumiere General Hospital</h1>
            <p className="text-sm opacity-60">AI Patient Coordination Dashboard</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span className="text-xs font-semibold uppercase tracking-wider text-green-400">System Online</span>
          </div>
          <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/10 overflow-hidden">
            <img src="https://ui-avatars.com/api/?name=Dr+Lumiere&background=0284c7&color=fff" alt="Profile" />
          </div>
        </div>
      </header>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* Left Column - Stats and Appointments */}
        <div className="lg:col-span-8 flex flex-col gap-8">

          {/* Stats Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-card p-6 flex flex-col gap-2">
              <div className="p-2 bg-blue-500/20 rounded-lg w-fit text-blue-400">
                <Users size={20} />
              </div>
              <p className="text-sm text-slate-400">Total Leads</p>
              <h3 className="text-3xl font-bold">{appointments.length + 124}</h3>
            </div>
            <div className="glass-card p-6 flex flex-col gap-2">
              <div className="p-2 bg-green-500/20 rounded-lg w-fit text-green-400">
                <Calendar size={20} />
              </div>
              <p className="text-sm text-slate-400">Bookings</p>
              <h3 className="text-3xl font-bold">{appointments.length}</h3>
            </div>
            <div className="glass-card p-6 flex flex-col gap-2">
              <div className="p-2 bg-purple-500/20 rounded-lg w-fit text-purple-400">
                <Activity size={20} />
              </div>
              <p className="text-sm text-slate-400">AI Accuracy</p>
              <h3 className="text-3xl font-bold">98.4%</h3>
            </div>
          </div>

          {/* Recent Appointments List */}
          <div className="glass-card flex-1 overflow-hidden flex flex-col">
            <div className="p-6 border-b border-white/5 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold">Recent Bookings</h2>
                <p className="text-sm text-slate-500">Appointments scheduled by AI Agent</p>
              </div>
              <button className="text-xs text-blue-400 hover:underline">View All</button>
            </div>

            <div className="flex-1 overflow-y-auto max-h-[500px]">
              {appointments.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-slate-600 gap-4">
                  <Clock size={48} className="opacity-20" />
                  <p>No appointments booked yet. Try the voice agent!</p>
                </div>
              ) : (
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-xs uppercase tracking-wider text-slate-500 border-b border-white/5 bg-white/5">
                      <th className="px-6 py-4 font-semibold">Patient</th>
                      <th className="px-6 py-4 font-semibold">Illness/Symptoms</th>
                      <th className="px-6 py-4 font-semibold">Scheduled For</th>
                      <th className="px-6 py-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {appointments.map((apt) => (
                      <tr key={apt.id} className="hover:bg-white/5 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="font-medium">{apt.name}</div>
                          <div className="text-xs text-slate-500">{apt.phone}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <AlertCircle size={14} className="text-yellow-500" />
                            <span className="text-sm truncate max-w-[200px]">{apt.symptoms}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm font-semibold text-blue-400">
                          {apt.time}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button className="p-2 hover:bg-white/10 rounded-lg group-hover:text-blue-400 transition-colors">
                            <ChevronRight size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Voice Agent Control & Insights */}
        <div className="lg:col-span-4 flex flex-col gap-8">

          <VoiceAgent instructions={instructions} />

          {/* Quick Insights Card */}
          <div className="glass-card p-6 bg-blue-600/10 border-blue-500/20">
            <div className="flex items-center gap-2 mb-4 text-blue-400">
              <MessageCircle size={18} />
              <h4 className="font-bold text-sm tracking-widest uppercase">AI Insight</h4>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed mb-4">
              "The AI agent is currently observing a 12% increase in respiratory-related inquiries compared to last week. Consider advising the outpatient department."
            </p>
            <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
              <div
                style={{ width: "75%" }}
                className="h-full bg-blue-500 transition-all duration-1000"
              />
            </div>
          </div>
        </div>

      </div>
    </main>
  );
}
