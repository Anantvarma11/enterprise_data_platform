import { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL, cn } from '../lib/utils';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
// Checking previous file list, I don't see table.tsx in components/ui. I'll stick to raw tailwind table for speed or verify next.
// I will implement a basic Table component inline or just use divs to be safe and fast.
// actually, let's just use standard HTML table with Tailwind classes for "Enterprise" look.

interface TableInfo {
    name: string;
    columns: number;
    rows: number;
}

interface ColumnInfo {
    column_name: string;
    data_type: string;
    is_nullable: string;
}

export const WarehousePage = () => {
    const [tables, setTables] = useState<TableInfo[]>([]);
    const [selectedTable, setSelectedTable] = useState<string | null>(null);
    const [schema, setSchema] = useState<ColumnInfo[]>([]);
    const [preview, setPreview] = useState<{ columns: string[], data: any[] } | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchTables();
    }, []);

    useEffect(() => {
        if (selectedTable) {
            fetchTableDetails(selectedTable);
        }
    }, [selectedTable]);

    const fetchTables = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/warehouse/tables`);
            setTables(res.data);
            if (res.data.length > 0 && !selectedTable) {
                setSelectedTable(res.data[0].name);
            }
        } catch (e) {
            console.error("Failed to fetch tables", e);
        }
    };

    const fetchTableDetails = async (tableName: string) => {
        setLoading(true);
        try {
            const schemaRes = await axios.get(`${API_BASE_URL}/warehouse/${tableName}/schema`);
            setSchema(schemaRes.data);

            const previewRes = await axios.get(`${API_BASE_URL}/warehouse/${tableName}/preview`);
            setPreview(previewRes.data);
        } catch (e) {
            console.error("Failed to fetch details", e);
        } finally {
            setLoading(false);
        }
    };

    const selectedTableInfo = tables.find(t => t.name === selectedTable);

    if (loading && !selectedTable) return <div>Loading...</div>; // Simple fallback

    return (
        <div className="flex h-[calc(100vh-theme(spacing.20))] gap-6">
            {/* Left Panel: Explorer */}
            <div className="w-1/4 border border-border rounded-lg bg-card flex flex-col">
                <div className="p-4 border-b border-border bg-muted/20">
                    <h3 className="font-semibold">Tables Explorer</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                        {tables.length} tables found
                    </p>
                </div>
                <div className="overflow-auto flex-1 p-2">
                    {tables.map(table => (
                        <div
                            key={table.name}
                            onClick={() => setSelectedTable(table.name)}
                            className={cn(
                                "px-3 py-2 rounded-md cursor-pointer text-sm mb-1 transition-colors flex justify-between items-center group",
                                selectedTable === table.name
                                    ? "bg-primary/10 text-primary font-medium"
                                    : "hover:bg-muted text-muted-foreground hover:text-foreground"
                            )}
                        >
                            <span className="truncate max-w-[180px]" title={table.name}>{table.name}</span>
                            <span className="text-xs opacity-50 group-hover:opacity-100">{table.rows} rows</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Right Panel: Overview */}
            <div className="flex-1 flex flex-col gap-6 overflow-hidden">
                {selectedTableInfo ? (
                    <>
                        {/* Header Box */}
                        <Card>
                            <CardHeader className="py-4">
                                <div className="flex justify-between items-center">
                                    <div>
                                        <CardTitle className="text-lg font-bold flex items-center gap-2">
                                            {selectedTableInfo.name}
                                        </CardTitle>
                                        <p className="text-sm text-muted-foreground mt-1">
                                            Rows: <span className="text-foreground font-medium">{selectedTableInfo.rows}</span> •
                                            Columns: <span className="text-foreground font-medium">{selectedTableInfo.columns}</span>
                                        </p>
                                    </div>
                                    <div className="text-xs bg-secondary px-2 py-1 rounded text-secondary-foreground">
                                        PostgreSQL Table
                                    </div>
                                </div>
                            </CardHeader>
                        </Card>

                        <div className="flex-1 overflow-auto grid gap-6">
                            {/* Schema View */}
                            <Card>
                                <CardHeader className="py-3 border-b border-border bg-muted/10">
                                    <CardTitle className="text-base">Schema Definition</CardTitle>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm text-left">
                                            <thead className="bg-muted/50 text-muted-foreground font-medium">
                                                <tr>
                                                    <th className="px-4 py-3">Column Name</th>
                                                    <th className="px-4 py-3">Data Type</th>
                                                    <th className="px-4 py-3">Nullable</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border">
                                                {schema.map((col, i) => (
                                                    <tr key={i} className="hover:bg-muted/10">
                                                        <td className="px-4 py-2 font-medium">{col.column_name}</td>
                                                        <td className="px-4 py-2 text-muted-foreground font-mono text-xs">{col.data_type}</td>
                                                        <td className="px-4 py-2 text-muted-foreground">{col.is_nullable}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    <div className="p-3 text-xs text-muted-foreground border-t border-border bg-muted/5">
                                        Schema is automatically inferred during ingestion.
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Data Preview */}
                            <Card className="flex flex-col flex-1 min-h-[300px]">
                                <CardHeader className="py-3 border-b border-border bg-muted/10 flex flex-row items-center justify-between">
                                    <CardTitle className="text-base">Data Preview (Limit 10)</CardTitle>
                                </CardHeader>
                                <CardContent className="p-0 flex-1 overflow-auto">
                                    {preview && (
                                        <table className="w-full text-sm text-left whitespace-nowrap">
                                            <thead className="bg-muted/50 text-muted-foreground font-medium sticky top-0">
                                                <tr>
                                                    {preview.columns.map(col => (
                                                        <th key={col} className="px-4 py-3 border-b border-border">{col}</th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border">
                                                {preview.data.map((row, i) => (
                                                    <tr key={i} className="hover:bg-muted/10">
                                                        {preview.columns.map(col => (
                                                            <td key={col} className="px-4 py-2 border-r border-border last:border-0">
                                                                {String(row[col])}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </>
                ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">Select a table to view details</div>
                )}
            </div>
        </div>
    );
};
