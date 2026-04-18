/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { Droplets, Search, Waves, Info, MapPin } from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area 
} from 'recharts';
import { Map, Marker, ZoomControl } from 'pigeon-maps';
import { motion, AnimatePresence } from 'motion/react';
import { query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { format } from 'date-fns';
import { readingsRef, type WaterReading } from './lib/firebase';
import { cn } from './lib/utils';

export default function App() {
  const [readings, setReadings] = useState<WaterReading[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(readingsRef, where('visibility', '==', 'public'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => {
        const rawData = doc.data();
        // Normalize createdAt
        let createdAt = rawData.createdAt;
        if (typeof createdAt === 'object' && createdAt?.seconds) {
          createdAt = new Date(createdAt.seconds * 1000).toISOString();
        }
        return { 
          id: doc.id, 
          ...rawData,
          createdAt 
        } as WaterReading;
      });
      setReadings(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const chartData = useMemo(() => {
    return [...readings].reverse().map(r => ({
      name: format(new Date(r.createdAt), 'HH:mm'),
      score: r.qualityScore,
      fullDate: format(new Date(r.createdAt), 'MMM dd, HH:mm')
    }));
  }, [readings]);

  const userReadings = useMemo(() => {
    if (!searchTerm) return [];
    return readings
      .filter(r => r.username.toLowerCase().includes(searchTerm.toLowerCase()))
      .reverse()
      .map(r => ({
        name: format(new Date(r.createdAt), 'HH:mm'),
        score: r.qualityScore,
        fullDate: format(new Date(r.createdAt), 'MMM dd, HH:mm')
      }));
  }, [readings, searchTerm]);

  const getScoreColor = (score: number) => {
    if (score < 40) return '#FF4B2B'; // accent-red
    if (score < 70) return '#FFD600'; // accent-yellow
    return '#00D1FF'; // accent-blue
  };

  return (
    <div className="min-h-screen bg-bg text-text p-6 md:p-8">
      {/* Header */}
      <header className="flex items-end justify-between mb-8 border-b border-panel-border pb-4">
        <div className="flex items-center gap-3">
          <Droplets className="w-8 h-8 text-accent-blue" />
          <h1 className="text-4xl font-display tracking-tight leading-none text-text">WATERLLOYD</h1>
        </div>
        <div className="admin-tag text-sm italic opacity-60 font-serif">
          System Administrator View // rev.{(process.env.GIT_COMMIT || 'v2.4.0').substring(0, 8)}
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (Span 2) */}
        <div className="lg:col-span-2 space-y-6">
          {/* World Map Section */}
          <section className="bg-panel border border-panel-border rounded p-4 h-[450px] relative flex flex-col">
            <h2 className="panel-title">Real-time Deployment Map</h2>
            <div className="bg-[#16171a] rounded-sm overflow-hidden flex-grow relative">
              <Map 
                height={400} 
                defaultCenter={[23.790528, 90.388361]} 
                defaultZoom={11}
                boxClassname="pigeon-filters"
              >
                <ZoomControl />
                {readings.map(r => (
                  <Marker 
                    key={r.id} 
                    anchor={[r.lat, r.lon]} 
                    width={10}
                  >
                    <div 
                      className="w-2.5 h-2.5 rounded-full" 
                      style={{ 
                        backgroundColor: getScoreColor(r.qualityScore),
                        boxShadow: `0 0 10px ${getScoreColor(r.qualityScore)}` 
                      }} 
                    />
                  </Marker>
                ))}
              </Map>
            </div>
            
            {/* Map Legend */}
            <div className="absolute bottom-6 right-6 z-10 bg-panel/90 backdrop-blur-sm p-3 border border-panel-border text-[10px] space-y-1 rounded">
              <p className="font-display uppercase opacity-50 mb-1">Score Index</p>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-accent-blue shadow-[0_0_5px_#00D1FF]" /> <span>Good (&gt;70)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-accent-yellow shadow-[0_0_5px_#FFD600]" /> <span>Fair (40-70)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-accent-red shadow-[0_0_5px_#FF4B2B]" /> <span>Critical (&lt;40)</span>
              </div>
            </div>
          </section>

          {/* Global Trend Chart */}
          <section className="bg-panel border border-panel-border rounded p-4 h-[300px] flex flex-col">
            <h2 className="panel-title">Global Quality Index (Trend)</h2>
            <div className="flex-grow border-l border-b border-panel-border mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis 
                    dataKey="name" 
                    stroke="rgba(255,255,255,0.2)" 
                    fontSize={10} 
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    stroke="rgba(255,255,255,0.2)" 
                    fontSize={10} 
                    tickLine={false}
                    axisLine={false}
                    domain={[0, 100]}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1E1F22', border: '1px solid rgba(255,255,255,0.1)', color: '#FAF9F6' }}
                    itemStyle={{ color: '#00D1FF' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="score" 
                    stroke="#00D1FF" 
                    strokeWidth={2} 
                    dot={false}
                    activeDot={{ r: 4, fill: '#00D1FF', stroke: '#1E1F22', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Right Column (Span 1) */}
        <div className="space-y-6">
          {/* User Search & Historical Chart */}
          <section className="bg-panel border border-panel-border rounded p-4">
            <h2 className="panel-title">User Analysis</h2>
            <div className="relative mb-4">
              <input 
                type="text" 
                placeholder="Search username..."
                className="w-full bg-black border border-panel-border rounded-sm py-2 px-3 text-text font-serif focus:outline-none focus:border-accent-blue transition-colors placeholder:text-gray-600 text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="stat-row flex gap-2.5 mt-2">
              {[
                { label: 'pH Level', value: readings[0]?.ph.toFixed(1) || '0.0' },
                { label: 'TDS', value: Math.round(readings[0]?.tds || 0) },
                { label: 'Temp', value: `${Math.round(readings[0]?.temperature || 0)}°C` }
              ].map((stat, i) => (
                <div key={i} className="flex-1 bg-white/5 p-2 rounded-sm">
                  <div className="text-[10px] uppercase opacity-50 mb-0.5">{stat.label}</div>
                  <div className="font-display text-lg">{stat.value}</div>
                </div>
              ))}
            </div>

            <div className="h-[120px] mt-4 border-l border-b border-panel-border">
              {userReadings.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={userReadings}>
                    <Area 
                      type="monotone" 
                      dataKey="score" 
                      stroke="#FFD600" 
                      strokeWidth={2}
                      fill="#FFD600"
                      fillOpacity={0.1}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-700 text-[10px] uppercase tracking-widest font-display opacity-50">
                  Search device...
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-panel-border">
              <div className="text-[10px] uppercase opacity-50 mb-1 font-display">Current Score</div>
              <div className="text-5xl font-display text-accent-blue leading-none">
                {readings[0]?.qualityScore.toFixed(1) || '0.0'}
              </div>
            </div>
          </section>

          {/* Educational Panel */}
          <section className="bg-[#1a1b1e] border border-panel-border border-l-3 border-l-accent-blue rounded p-4 font-serif">
            <h2 className="panel-title">End Water Pollution</h2>
            <ul className="space-y-2.5 mt-2">
              {[
                "Reduce chemical use in households to protect groundwater.",
                "Dispose of heavy metals and oils at designated facilities.",
                "Support local river cleanup initiatives annually.",
                "Minimize plastic waste; microplastics are the silent killer of lakes.",
                "Monitor industrial runoff in your local area and report leaks."
              ].map((item, i) => (
                <li key={i} className="text-sm leading-tight text-gray-400 pl-4 relative">
                  <span className="absolute left-0 text-accent-blue">•</span>
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>

      {/* Footer Stats */}
      <footer className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Network Nodes', value: `${readings.length}` },
          { label: 'Last Signal', value: readings[0] ? format(new Date(readings[0].createdAt), 'HH:mm:ss') : 'N/A' },
          { label: 'Avg Quality', value: readings.length ? `${Math.round(readings.reduce((a,b) => a + b.qualityScore, 0) / readings.length)}%` : '0%' },
          { label: 'Region State', value: 'Steady' },
        ].map((stat, i) => (
          <div key={i} className="bg-panel border border-panel-border p-3 rounded flex flex-col justify-center">
            <p className="text-[10px] uppercase tracking-widest text-gray-500 mb-1 font-display">{stat.label}</p>
            <p className="text-xl font-display">{stat.value}</p>
          </div>
        ))}
      </footer>
    </div>
  );
}
