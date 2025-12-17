import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import axios from 'axios';
import { API_BASE_URL } from '../lib/utils';
import { RefreshCw } from 'lucide-react';
import { Button } from '../components/ui/button';

interface KPI {
    label: string;
    value: string;
    delta: string;
}

interface ChartData {
    name: string;
    value: number;
}

interface PipelineStatus {
    name: string;
    status: string;
    time: string;
}

export const Dashboard = () => {
    const [kpis, setKpis] = useState<KPI[]>([]);
    const [ingestionData, setIngestionData] = useState<ChartData[]>([]);
    const [cumulativeData, setCumulativeData] = useState<ChartData[]>([]);
    const [pipelines, setPipelines] = useState<PipelineStatus[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const kpiRes = await axios.get(`${API_BASE_URL}/metrics/kpi`);
            setKpis(kpiRes.data.kpis);

            const chartRes = await axios.get(`${API_BASE_URL}/metrics/ingestion-history`);
            setIngestionData(chartRes.data);

            const cumRes = await axios.get(`${API_BASE_URL}/metrics/ingestion-cumulative`);
            setCumulativeData(cumRes.data);

            const pipeRes = await axios.get(`${API_BASE_URL}/metrics/pipeline-status`);
            setPipelines(pipeRes.data);
        } catch (e) {
            console.error("Failed to fetch dashboard data", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 5000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                <div className="flex items-center gap-2">
                    <Button onClick={fetchData} variant="outline" size="sm" disabled={loading}>
                        <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                </div>
            </div>

            {/* KPI Row */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {kpis.length > 0 ? kpis.map((kpi, i) => (
                    <Card key={i}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                {kpi.label}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{kpi.value}</div>
                            <p className="text-xs text-muted-foreground">
                                <span className="text-green-500">{kpi.delta}</span>
                            </p>
                        </CardContent>
                    </Card>
                )) : (
                    Array(4).fill(0).map((_, i) => (
                        <Card key={i} className="animate-pulse">
                            <CardHeader className="h-16 bg-muted/20" />
                            <CardContent className="h-12 bg-muted/10 mt-2" />
                        </Card>
                    ))
                )}
            </div>

            {/* Charts Row */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                {/* Cumulative Growth Chart */}
                <Card className="col-span-4">
                    <CardHeader>
                        <CardTitle>Data Platform Growth (Total Rows)</CardTitle>
                    </CardHeader>
                    <CardContent className="pl-2">
                        <div className="h-[300px] w-full">
                            {cumulativeData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={cumulativeData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                                        <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value: number) => `${value / 1000}k`} />
                                        <Tooltip
                                            contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}
                                            itemStyle={{ color: 'hsl(var(--foreground))' }}
                                        />
                                        <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} activeDot={{ r: 6 }} />
                                    </LineChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                                    No data history available.
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Recent Pipelines */}
                <Card className="col-span-3">
                    <CardHeader>
                        <CardTitle>Recent Pipelines</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {pipelines.length > 0 ? pipelines.map((job, i) => (
                                <div key={i} className="flex items-center justify-between border-b border-border pb-2 last:border-0">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-2 h-2 rounded-full ${job.status === 'success' ? 'bg-green-500' : job.status === 'running' ? 'bg-blue-500' : 'bg-red-500'}`}></div>
                                        <span className="text-sm font-medium">{job.name}</span>
                                    </div>
                                    <span className="text-xs text-muted-foreground">{job.time}</span>
                                </div>
                            )) : (
                                <div className="flex flex-col gap-4 py-4 text-center">
                                    <div>
                                        <h4 className="font-semibold text-foreground">No pipeline executions yet.</h4>
                                        <p className="text-sm text-muted-foreground mt-1 max-w-[90%] mx-auto">
                                            Pipelines are automated workflows that transform and validate ingested data.
                                            They typically run after ingestion or on a schedule.
                                        </p>
                                    </div>
                                    <div className="text-xs text-muted-foreground/60 border-t border-border pt-4 mt-2">
                                        Pipeline orchestration is scaffolded and ready for the next phase.
                                    </div>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Secondary Row: Daily Ingestion Activity */}
            <div className="grid gap-4 md:grid-cols-1">
                <Card>
                    <CardHeader>
                        <CardTitle>Ingestion Events (Live)</CardTitle>
                    </CardHeader>
                    <CardContent className="pl-2">
                        <div className="h-[250px] w-full">
                            {ingestionData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={ingestionData}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                                        <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                                        <Tooltip
                                            contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}
                                            itemStyle={{ color: 'hsl(var(--foreground))' }}
                                            cursor={{ fill: 'hsl(var(--muted)/0.2)' }}
                                        />
                                        <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                                    Waiting for ingestion events...
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};
