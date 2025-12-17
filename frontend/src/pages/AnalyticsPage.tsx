import { useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../lib/utils';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Play, Save, Clock, ChevronRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface QueryResult {
    columns: string[];
    data: any[];
}

interface SavedQuery {
    id: number;
    name: string;
    sql: string;
}

// Mock saved queries for MVP without DB changes
const DEFAULT_QUERIES: SavedQuery[] = [
    { id: 1, name: "Row Counts by Table", sql: "SELECT table_name, (SELECT count(*) FROM information_schema.columns WHERE table_name=t.table_name) as cols FROM information_schema.tables t WHERE table_schema='public'" },
    { id: 2, name: "Recent Ingestion Logs", sql: "SELECT created_at, filename, rows_ingested FROM ingestionlog ORDER BY created_at DESC LIMIT 5" },
    { id: 3, name: "Ingestion Trends (Visualize)", sql: "SELECT created_at::date as date, sum(rows_ingested) as total FROM ingestionlog GROUP BY 1 ORDER BY 1" }
];

export const AnalyticsPage = () => {
    const [sql, setSql] = useState("SELECT * FROM ingestionlog LIMIT 10;");
    const [result, setResult] = useState<QueryResult | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [executionTime, setExecutionTime] = useState<number | null>(null);
    const [savedQueries, setSavedQueries] = useState<SavedQuery[]>(() => {
        const saved = localStorage.getItem('edp_saved_queries');
        return saved ? JSON.parse(saved) : DEFAULT_QUERIES;
    });

    const handleRun = async () => {
        setLoading(true);
        setError(null);
        setResult(null);
        const start = performance.now();
        try {
            const res = await axios.post(`${API_BASE_URL}/query/execute`, { sql });
            setResult(res.data);
            setExecutionTime(Math.round(performance.now() - start));
        } catch (e: any) {
            setError(e.response?.data?.detail || "Query execution failed");
        } finally {
            setLoading(false);
        }
    };

    const handleSave = () => {
        const name = prompt("Enter query name:");
        if (name) {
            const newQuery = { id: Date.now(), name, sql };
            const updated = [...savedQueries, newQuery];
            setSavedQueries(updated);
            localStorage.setItem('edp_saved_queries', JSON.stringify(updated));
        }
    };

    // Auto-viz logic: Simple heuristic
    // If < 20 rows and has number column, show chart
    const canVisualize = result && result.data.length > 0 && result.data.length < 50;
    const numberCol = result?.columns.find(col => typeof result.data[0][col] === 'number');
    const labelCol = result?.columns.find(col => col !== numberCol);

    return (
        <div className="flex h-[calc(100vh-theme(spacing.20))] gap-6">
            {/* Left Sidebar: Saved Queries */}
            <div className="w-64 border border-border rounded-lg bg-card flex flex-col">
                <div className="p-4 border-b border-border bg-muted/20">
                    <h3 className="font-semibold">Saved Queries</h3>
                </div>
                <div className="overflow-auto flex-1 text-sm">
                    {savedQueries.map(q => (
                        <div
                            key={q.id}
                            onClick={() => setSql(q.sql)}
                            className="px-4 py-3 border-b border-border cursor-pointer hover:bg-muted/50 transition-colors"
                        >
                            <div className="font-medium flex items-center gap-2">
                                <ChevronRight className="w-3 h-3 text-muted-foreground" />
                                {q.name}
                            </div>
                            <div className="text-xs text-muted-foreground truncate mt-1 font-mono pl-5">
                                {q.sql}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Main Area */}
            <div className="flex-1 flex flex-col gap-4 overflow-hidden">
                {/* Editor */}
                <Card className="flex flex-col min-h-[200px]">
                    <CardHeader className="py-3 bg-muted/20 border-b border-border flex flex-row items-center justify-between">
                        <div className="flex items-center gap-2">
                            <CardTitle className="text-base">SQL Editor</CardTitle>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button size="sm" variant="secondary" onClick={handleSave}>
                                <Save className="w-4 h-4 mr-2" /> Save
                            </Button>
                            <Button size="sm" onClick={handleRun} disabled={loading}>
                                <Play className="w-4 h-4 mr-2" />
                                {loading ? 'Running...' : 'Run Query'}
                            </Button>
                        </div>
                    </CardHeader>
                    <div className="flex-1 p-0 relative">
                        <textarea
                            className="w-full h-full p-4 font-mono text-sm resize-none focus:outline-none bg-card text-foreground"
                            value={sql}
                            onChange={(e) => setSql(e.target.value)}
                            spellCheck={false}
                        />
                    </div>
                </Card>

                {/* Results & Viz */}
                <div className="flex-1 overflow-auto flex flex-col gap-4">
                    {error && (
                        <div className="bg-red-100 border border-red-200 text-red-800 p-4 rounded-md text-sm font-mono dark:bg-red-900/30 dark:text-red-400 dark:border-red-900">
                            {error}
                        </div>
                    )}

                    {result && (
                        <>
                            <Card className="flex-1 flex flex-col overflow-hidden">
                                <CardHeader className="py-2 border-b border-border bg-muted/10 flex flex-row justify-between items-center">
                                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                        <div className="flex items-center gap-1">
                                            <Clock className="w-3 h-3" />
                                            {executionTime}ms
                                        </div>
                                        <div>{result.data.length} rows</div>
                                    </div>
                                    <div className="text-xs text-muted-foreground font-mono">
                                        ReadOnly Session
                                    </div>
                                </CardHeader>
                                <CardContent className="p-0 overflow-auto">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-muted/50 font-medium sticky top-0">
                                            <tr>
                                                {result.columns.map(c => (
                                                    <th key={c} className="px-4 py-2 border-b border-border">{c}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {result.data.map((row, i) => (
                                                <tr key={i} className="hover:bg-muted/10 font-mono text-xs">
                                                    {result.columns.map(c => (
                                                        <td key={c} className="px-4 py-2 border-r border-border last:border-0 truncate max-w-[200px]">
                                                            {String(row[c])}
                                                        </td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </CardContent>
                            </Card>

                            {/* Auto Visualization */}
                            {canVisualize && numberCol && labelCol && (
                                <Card className="h-[300px]">
                                    <CardHeader className="py-3">
                                        <CardTitle className="text-sm">Auto-Generated Visualization</CardTitle>
                                    </CardHeader>
                                    <CardContent className="h-[240px] w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={result.data}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                                <XAxis dataKey={labelCol} fontSize={12} />
                                                <YAxis fontSize={12} />
                                                <Tooltip
                                                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}
                                                />
                                                <Bar dataKey={numberCol} fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </CardContent>
                                    <div className="px-4 pb-2 text-xs text-muted-foreground text-center">
                                        Same SQL powers dashboards and ad-hoc analysis.
                                    </div>
                                </Card>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};
