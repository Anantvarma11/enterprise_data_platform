import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Upload, FileText, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { API_BASE_URL, cn } from '../lib/utils';
import axios from 'axios';

interface DataSource {
    id: number;
    name: string;
    type: string;
    created_at: string;
    config: any;
}

export const IngestionPage = () => {
    const [sources, setSources] = useState<DataSource[]>([]);
    const [uploading, setUploading] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [sourceName, setSourceName] = useState('');
    const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);

    const fetchSources = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/ingestion/sources`);
            setSources(res.data);
        } catch (e) {
            console.error("Failed to fetch sources", e);
        }
    };

    useEffect(() => {
        fetchSources();
    }, []);

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file || !sourceName) return;

        setUploading(true);
        setStatus(null);

        const formData = new FormData();
        formData.append('file', file);
        formData.append('source_name', sourceName);

        try {
            await axios.post(`${API_BASE_URL}/ingestion/upload`, formData);
            setStatus({ type: 'success', message: 'File ingested successfully!' });
            fetchSources();
            setFile(null);
            setSourceName('');
        } catch (err: any) {
            console.error("Upload error:", err);
            const errorMessage = err.response?.data?.detail || err.message || 'Upload failed';
            setStatus({ type: 'error', message: errorMessage });
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="space-y-6 max-w-5xl mx-auto">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Data Ingestion</h1>
                    <p className="text-muted-foreground mt-1">Connect new data sources or upload files.</p>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                {/* Upload Card */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Upload className="w-5 h-5 text-primary" />
                            Upload CSV
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleUpload} className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Source Name</label>
                                <input
                                    type="text"
                                    className="w-full flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                    placeholder="e.g. Sales Jan 2024"
                                    value={sourceName}
                                    onChange={(e) => setSourceName(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="border-2 border-dashed border-border rounded-lg p-6 flex flex-col items-center justify-center gap-2 text-center hover:bg-muted/50 transition-colors cursor-pointer relative">
                                <input
                                    type="file"
                                    accept=".csv"
                                    className="absolute inset-0 opacity-0 cursor-pointer"
                                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                                />
                                <FileText className="w-8 h-8 text-muted-foreground" />
                                <div className="text-sm font-medium">
                                    {file ? file.name : "Drag PDF/CSV or click to browse"}
                                </div>
                                <div className="text-xs text-muted-foreground">Max 10MB</div>
                            </div>

                            {status && (
                                <div className={cn("p-3 rounded-md text-sm flex items-center gap-2", status.type === 'success' ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400")}>
                                    {status.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                                    {status.message}
                                </div>
                            )}

                            <Button type="submit" disabled={uploading || !file || !sourceName} className="w-full">
                                {uploading ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : null}
                                {uploading ? 'Ingesting...' : 'Start Ingestion'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Recent Activity Card */}
                <Card>
                    <CardHeader>
                        <CardTitle>Recent Sources</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {sources.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground text-sm">No sources found.</div>
                        ) : (
                            <div className="space-y-4">
                                {sources.map((src) => (
                                    <div key={src.id} className="flex items-center justify-between border-b border-border pb-3 last:border-0 last:pb-0">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                                CSV
                                            </div>
                                            <div>
                                                <div className="font-medium">{src.name}</div>
                                                <div className="text-xs text-muted-foreground">{new Date(src.created_at).toLocaleString()}</div>
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            <span className="text-xs bg-secondary px-2 py-1 rounded-full text-secondary-foreground font-medium uppercase">{src.type}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};
