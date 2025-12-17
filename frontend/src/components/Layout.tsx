import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Database, Activity, FileJson, Settings, Layers } from 'lucide-react';
import { cn } from '../lib/utils';

const SidebarItem = ({ icon: Icon, label, to }: { icon: any, label: string, to: string }) => {
    const location = useLocation();
    const isActive = location.pathname === to;

    return (
        <Link to={to} className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-md transition-colors text-sm font-medium",
            isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}>
            <Icon className="w-4 h-4" />
            {label}
        </Link>
    );
};

export const Layout = ({ children }: { children: React.ReactNode }) => {
    return (
        <div className="flex h-screen bg-background text-foreground">
            {/* Sidebar */}
            <div className="w-64 border-r border-border bg-card p-4 flex flex-col gap-6">
                <div className="flex items-center gap-2 px-2">
                    <div className="w-8 h-8 rounded bg-primary flex items-center justify-center">
                        <Layers className="text-primary-foreground w-5 h-5" />
                    </div>
                    <span className="font-bold text-lg tracking-tight">DataPlatform</span>
                </div>

                <nav className="flex flex-col gap-1">
                    <SidebarItem icon={LayoutDashboard} label="Dashboard" to="/" />
                    <SidebarItem icon={FileJson} label="Ingestion" to="/ingestion" />
                    <SidebarItem icon={Database} label="Data Warehouse" to="/warehouse" />
                    <SidebarItem icon={Activity} label="Analytics & SQL" to="/analytics" />
                    <SidebarItem icon={Settings} label="Settings" to="/settings" />
                </nav>

                <div className="mt-auto px-2 py-4 border-t border-border">
                    <div className="text-xs text-muted-foreground">
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-green-500"></div>
                            System Operational
                        </div>
                        <div className="mt-1">v1.0.0-mvp</div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden">
                <header className="h-14 border-b border-border bg-card/50 px-6 flex items-center justify-between backdrop-blur supports-[backdrop-filter]:bg-card/50">
                    <h2 className="font-semibold text-sm text-muted-foreground">Enterprise Data Platform</h2>
                    <div className="flex items-center gap-4">
                        {/* User profile placeholder */}
                        <div className="w-8 h-8 rounded-full bg-muted border border-border"></div>
                    </div>
                </header>
                <main className="flex-1 overflow-auto p-6">
                    {children}
                </main>
            </div>
        </div>
    );
};
