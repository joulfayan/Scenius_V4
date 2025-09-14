
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Project } from '@/api/entities';
import { Budget } from '@/api/entities';
import { BudgetAccount } from '@/api/entities';
import { BudgetLine } from '@/api/entities';
import { InvokeLLM } from '@/api/integrations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Sparkles, Plus, Trash2, Download, Edit, ChevronDown, ChevronUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { useLanguage } from '@/components/language/LanguageProvider';
import { cn } from "@/lib/utils";
import { ACCOUNTS_SEED } from './accounts';
import { exportBudgetToPdf } from '@/api/functions';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { useTheme } from '@/components/theme/ThemeProvider';

const SECTIONS = {
    ATL: { name: 'Above the Line', ar_name: 'فوق الخط' },
    Production: { name: 'Production', ar_name: 'الإنتاج' },
    Post: { name: 'Post-Production', ar_name: 'ما بعد الإنتاج' },
    Other: { name: 'Other / Overhead', ar_name: 'أخرى / نفقات عامة' }
};

const CURRENCIES = {
  USD: { symbol: '$', name: 'US Dollar' },
  EUR: { symbol: '€', name: 'Euro' },
  AED: { symbol: 'AED', name: 'UAE Dirham' },
  GBP: { symbol: '£', name: 'British Pound' },
};

const BudgetSettingsModal = ({ budget, onSave, children }) => {
    const [currency, setCurrency] = useState(budget?.currency || 'USD');
    const [bondFee, setBondFee] = useState(budget?.bond_fee_pct || 3);
    const [contingency, setContingency] = useState(budget?.contingency_pct || 10);
    const [isOpen, setIsOpen] = useState(false);
    const { t } = useLanguage(); // Added for translation

    const handleSave = () => {
        onSave({
            currency,
            bond_fee_pct: bondFee,
            contingency_pct: contingency
        });
        setIsOpen(false);
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="bg-[var(--surface-1)] border-[var(--line)]">
                <DialogHeader>
                    <DialogTitle className="text-[var(--fg)]">{t('budget_settings') || 'Budget Settings'}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div>
                        <label className="text-sm font-medium text-[var(--fg)]">{t('currency') || 'Currency'}</label>
                        <Select value={currency} onValueChange={setCurrency}>
                            <SelectTrigger className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {Object.entries(CURRENCIES).map(([code, { name }]) => (
                                    <SelectItem key={code} value={code}>{name} ({code})</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                     <div>
                        <label className="text-sm font-medium text-[var(--fg)]">{t('bond_fee') || 'Bond Fee'} (%)</label>
                        <Input type="number" value={bondFee} onChange={e => setBondFee(parseFloat(e.target.value))} className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]" />
                    </div>
                    <div>
                        <label className="text-sm font-medium text-[var(--fg)]">{t('contingency') || 'Contingency'} (%)</label>
                        <Input type="number" value={contingency} onChange={e => setContingency(parseFloat(e.target.value))} className="bg-[var(--surface-2)] border-[var(--line)] text-[var(--fg)]"/>
                    </div>
                </div>
                <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setIsOpen(false)}>{t('cancel') || 'Cancel'}</Button>
                    <Button onClick={handleSave}>{t('save') || 'Save'}</Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

const BudgetEditor = ({ projectId }) => {
    const [project, setProject] = useState(null);
    const [budget, setBudget] = useState(null);
    const [accounts, setAccounts] = useState([]);
    const [budgetLines, setLines] = useState([]); // These are BudgetLine entities
    const [isLoading, setIsLoading] = useState(true);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isExporting, setIsExporting] = useState(false); // New state for export button
    const [openDropdowns, setOpenDropdowns] = useState(new Set()); // Renamed from expandedAccounts
    const { t, isRTL } = useLanguage();
    const { getCategoryClassNames } = useTheme();

    const currencySymbol = useMemo(() => CURRENCIES[budget?.currency]?.symbol || '$', [budget]);

    const toggleDropdown = (accountId) => {
        setOpenDropdowns(prev => {
            const newSet = new Set(prev);
            if (newSet.has(accountId)) {
                newSet.delete(accountId);
            } else {
                newSet.add(accountId);
            }
            return newSet;
        });
    };

    const closeAllDropdowns = useCallback(() => {
        setOpenDropdowns(new Set());
    }, []);

    // Close dropdowns when clicking outside
    const handleClickOutside = useCallback((event) => {
        // Check if the click target is outside of any dropdown container
        if (!event.target.closest('.dropdown-container')) {
            closeAllDropdowns();
        }
    }, [closeAllDropdowns]);

    useEffect(() => {
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [handleClickOutside]);

    const loadData = useCallback(async () => {
        setIsLoading(true);
        try {
            const fetchedProject = await Project.get(projectId);
            setProject(fetchedProject);

            let fetchedBudget = await Budget.filter({ project_id: projectId }).then(b => b[0]);
            if (!fetchedBudget) {
                fetchedBudget = await Budget.create({ project_id: projectId, title: `${fetchedProject.title} Budget`, currency: 'USD' });
            }
            setBudget(fetchedBudget);

            let fetchedAccounts = await BudgetAccount.filter({ budget_id: fetchedBudget.id });
            if (fetchedAccounts.length === 0) {
                const accountsToCreate = ACCOUNTS_SEED.map(acc => ({ ...acc, budget_id: fetchedBudget.id }));
                await BudgetAccount.bulkCreate(accountsToCreate);
                fetchedAccounts = await BudgetAccount.filter({ budget_id: fetchedBudget.id });
            }
            setAccounts(fetchedAccounts);
            // Expand all accounts by default on initial load
            setOpenDropdowns(new Set(fetchedAccounts.map(a => a.id))); 

            const fetchedLines = await BudgetLine.filter({ budget_id: fetchedBudget.id });
            setLines(fetchedLines);

        } catch (error) {
            console.error("Error loading budget data:", error);
            toast.error(t('error_loading_data') || 'Error loading data');
        }
        setIsLoading(false);
    }, [projectId, t]);

    useEffect(() => {
        loadData();
    }, [loadData]);
    
    const handleGenerateFromBreakdown = async () => {
        setIsGenerating(true);
        try {
            const breakdownElementsForPrompt = project?.breakdown_elements?.map(l => ({
                id: l.id,
                type: l.element_type,
                name: l.name,
                description: l.description,
                quantity: l.quantity,
                scene_number: l.scene_number
            })) || [];

            const prompt = `You are a film production budget expert. Analyze the provided film script and breakdown elements. Generate budget line items for each breakdown element, mapping them to appropriate budget account codes.

Script: ${project?.script_content || "No script provided."}

Breakdown Elements: ${JSON.stringify(breakdownElementsForPrompt)}

Budget Account Codes Available: ${ACCOUNTS_SEED.map(a => `${a.code} - ${a.name}`).join(', ')}

For each breakdown element, create budget line items with:
- account_code: matching the element type to appropriate account
- label: descriptive name for the budget line
- qty: estimated quantity needed
- unit: appropriate unit (Day, Week, Each, Lump Sum, etc.)
- rate: estimated cost per unit
- notes: any special considerations
- source_element_id: the original breakdown element ID for tracking

Map breakdown element types to accounts as follows:
- cast_members -> 10-00 to 19-99 (Above the Line)
- costumes -> 35-00 to 35-99 (Wardrobe)
- props -> 38-00 to 38-99 (Set Decoration/Props)  
- vehicles -> 40-00 to 40-99 (Transportation)
- locations -> 25-00 to 25-99 (Location)
- makeup -> 33-00 to 33-99 (Makeup and Hair)
- special_effects -> 36-00 to 36-99 (Special Effects)
- sound -> 41-00 to 41-99 (Sound)`;
            
            const result = await InvokeLLM({
                prompt,
                response_json_schema: {
                    type: "object",
                    properties: {
                        budget_lines: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    account_code: { type: "string" },
                                    label: { type: "string" },
                                    qty: { type: "number" },
                                    unit: { type: "string", enum: ["Day", "Week", "Flat", "Each", "Hour", "Lump Sum"] },
                                    rate: { type: "number" },
                                    notes: { type: "string" },
                                    source_element_id: { type: "string" }
                                },
                                required: ["account_code", "label", "qty", "unit", "rate"]
                            }
                        }
                    }
                }
            });

            if (result && result.budget_lines) {
                const linesToCreate = [];
                
                for (const line of result.budget_lines) {
                    const account = accounts.find(a => a.code === line.account_code);
                    if (!account) continue; // Skip if account not found

                    const breakdownElement = project?.breakdown_elements?.find(el => el.id === line.source_element_id);
                    
                    const budgetLineData = {
                        budget_id: budget.id,
                        budget_account_id: account.id,
                        label: line.label,
                        qty: line.qty,
                        rate: line.rate,
                        unit: line.unit,
                        notes: line.notes || '',
                    };

                    if (breakdownElement) {
                        let sourceType = 'General';
                        switch (breakdownElement.element_type) {
                            case 'cast_members':
                                sourceType = 'Cast';
                                break;
                            case 'costumes':
                                sourceType = 'Wardrobe';
                                break;
                            case 'props':
                                sourceType = 'Prop';
                                break;
                            case 'vehicles':
                                sourceType = 'Vehicle';
                                break;
                            case 'locations':
                                sourceType = 'Location';
                                break;
                            case 'makeup':
                                sourceType = 'Wardrobe';
                                break;
                            case 'special_effects':
                                sourceType = 'SFX';
                                break;
                            case 'sound':
                                sourceType = 'Equipment';
                                break;
                            default:
                                sourceType = 'General';
                        }

                        budgetLineData.source_ref = {
                            type: sourceType,
                            id: breakdownElement.id,
                            sceneIds: breakdownElement.scene_number ? [breakdownElement.scene_number] : []
                        };
                    }

                    linesToCreate.push(budgetLineData);
                }

                if (linesToCreate.length > 0) {
                    await Promise.all(
                        linesToCreate.map(lineData => BudgetLine.create(lineData))
                    );
                    
                    toast.success(`Generated ${linesToCreate.length} budget line items from breakdown!`);
                    loadData();
                } else {
                    toast.info('AI did not generate any budget line items.');
                }
            }
        } catch (error) {
            console.error("AI Budget Generation Error:", error);
            toast.error("Failed to generate budget from breakdown.");
        }
        setIsGenerating(false);
    };

    const handleExport = async () => {
        setIsExporting(true);
        try {
            toast.info(t('generating_pdf') || "Generating PDF...");
            const response = await exportBudgetToPdf({ budgetId: budget.id });
            
            if (response.data) {
                const blob = new Blob([response.data], { type: 'application/pdf' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${project.title}-Budget.pdf`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                toast.success(t('pdf_exported_successfully') || "PDF exported successfully!");
            } else {
                throw new Error("No PDF data received");
            }
        } catch (error) {
            console.error("Error exporting PDF:", error);
            toast.error(t('failed_to_export_pdf') || "Failed to export PDF. Please try again.");
        } finally {
            setIsExporting(false);
        }
    };

    const handleAddLine = async (accountId) => {
        await BudgetLine.create({
            budget_id: budget.id,
            budget_account_id: accountId,
            label: t('new_item') || "New Item",
            qty: 1,
            rate: 0,
            unit: 'Flat',
            notes: '',
        });
        loadData();
    };

    const handleDeleteLine = async (lineId) => {
        await BudgetLine.delete(lineId);
        setLines(prev => prev.filter(l => l.id !== lineId));
    };

    const handleLineChange = async (lineId, field, value) => {
        const numericFields = ['qty', 'rate', 'fringe_pct', 'tax_pct', 'actual_amount', 'paid_amount'];
        const parsedValue = numericFields.includes(field) ? parseFloat(value) || 0 : value;

        const updatedLines = budgetLines.map(l => l.id === lineId ? { ...l, [field]: parsedValue } : l);
        setLines(updatedLines);
        
        await BudgetLine.update(lineId, { [field]: parsedValue });
    };

    const handleSaveSettings = async (settings) => {
        try {
            const updatedBudget = await Budget.update(budget.id, settings);
            setBudget(updatedBudget);
            toast.success(t('budget_settings_saved') || "Budget settings saved!");
        } catch (error) {
            console.error("Error saving budget settings:", error);
            toast.error(t('failed_to_save_settings') || "Failed to save settings.");
        }
    };

    // Helper function to calculate estimated cost for a line
    const calculateLineEstimated = useCallback((line) => {
        return (line.qty * line.rate) * (1 + (line.fringe_pct || 0) / 100) * (1 + (line.tax_pct || 0) / 100);
    }, []);

    const sectionsData = useMemo(() => {
        const data = {};
        Object.entries(SECTIONS).forEach(([sectionKey, sectionInfo]) => {
            data[sectionKey] = {
                title: isRTL ? sectionInfo.ar_name : sectionInfo.name,
                accounts: []
            };
        });

        accounts.forEach(account => {
            const linesForAccount = budgetLines.filter(l => l.budget_account_id === account.id);
            const accountTotal = linesForAccount.reduce((sum, line) => sum + calculateLineEstimated(line), 0);
            
            if (data[account.section]) {
                data[account.section].accounts.push({
                    id: account.id,
                    code: account.code,
                    name: isRTL ? account.ar_name : account.name,
                    total: accountTotal,
                    order: account.order
                });
            }
        });

        Object.values(data).forEach(section => {
            section.accounts.sort((a, b) => a.order - b.order);
        });

        return data;
    }, [accounts, budgetLines, isRTL, calculateLineEstimated]);
    
    const grandTotals = useMemo(() => {
        const subtotal = Object.values(sectionsData).reduce((sum, section) => 
            sum + section.accounts.reduce((accSum, account) => accSum + account.total, 0), 0
        );
        const bondFee = subtotal * ((budget?.bond_fee_pct || 0) / 100);
        const contingency = (subtotal + bondFee) * ((budget?.contingency_pct || 0) / 100);
        const grandTotal = subtotal + bondFee + contingency;
        return { subtotal, bondFee, contingency, grandTotal };
    }, [sectionsData, budget]);

    const renderLine = (line) => {
        const estimated = calculateLineEstimated(line);
        const payable = (line.actual_amount || 0) - (line.paid_amount || 0);
        const variance = estimated - (line.actual_amount || 0);
        const hasSourceConnection = line.source_ref && line.source_ref.id;

        return (
            <TableRow key={line.id} className="hover:bg-[var(--surface-2)]/50 text-xs border-b border-[var(--line)]">
                <TableCell className="pl-12">
                    <div className="flex flex-col">
                        <Input 
                            value={line.label} 
                            onChange={e => handleLineChange(line.id, 'label', e.target.value)} 
                            className="h-8 bg-transparent border-0 focus-visible:ring-1 focus-visible:ring-[var(--accent)]"
                        />
                        {hasSourceConnection && (
                             <div className="text-xs text-[var(--accent)] mt-1 ml-2" title={`${t('connected_to') || 'Connected to'} ${line.source_ref.type}: ${line.source_ref.id}`}>
                               • {line.source_ref.type}
                             </div>
                        )}
                    </div>
                </TableCell>
                <TableCell className="text-center">
                    <Input value={line.qty} type="number" onChange={e => handleLineChange(line.id, 'qty', e.target.value)} className="h-8 w-16 bg-transparent border-0 focus-visible:ring-1 focus-visible:ring-[var(--accent)] text-center"/>
                </TableCell>
                <TableCell>
                    <Select value={line.unit} onValueChange={val => handleLineChange(line.id, 'unit', val)}>
                        <SelectTrigger className="h-8 bg-transparent border-0 focus-visible:ring-1 focus-visible:ring-[var(--accent)]"><SelectValue /></SelectTrigger>
                        <SelectContent className="bg-[var(--surface-1)] text-[var(--fg)] border-[var(--line)]">
                            <SelectItem value="Day">{t('day') || 'Day'}</SelectItem>
                            <SelectItem value="Week">{t('week') || 'Week'}</SelectItem>
                            <SelectItem value="Flat">{t('flat') || 'Flat'}</SelectItem>
                            <SelectItem value="Each">{t('each') || 'Each'}</SelectItem>
                            <SelectItem value="Hour">{t('hour') || 'Hour'}</SelectItem>
                            <SelectItem value="Lump Sum">{t('lump_sum') || 'Lump Sum'}</SelectItem>
                        </SelectContent>
                    </Select>
                </TableCell>
                <TableCell className="text-right">
                    <Input value={line.rate} type="number" onChange={e => handleLineChange(line.id, 'rate', e.target.value)} className="h-8 w-24 bg-transparent border-0 focus-visible:ring-1 focus-visible:ring-[var(--accent)] text-right"/>
                </TableCell>
                <TableCell className="text-[var(--fg)] text-right">{currencySymbol}{estimated.toFixed(2)}</TableCell>
                <TableCell className="text-right">
                    <Input value={line.actual_amount} type="number" onChange={e => handleLineChange(line.id, 'actual_amount', e.target.value)} className="h-8 w-24 bg-transparent border-0 focus-visible:ring-1 focus-visible:ring-[var(--accent)] text-right"/>
                </TableCell>
                <TableCell className="text-right">
                    <Input value={line.paid_amount} type="number" onChange={e => handleLineChange(line.id, 'paid_amount', e.target.value)} className="h-8 w-24 bg-transparent border-0 focus-visible:ring-1 focus-visible:ring-[var(--accent)] text-right"/>
                </TableCell>
                <TableCell className="text-[var(--fg)] text-right">{currencySymbol}{payable.toFixed(2)}</TableCell>
                <TableCell className={cn("text-[var(--fg)] text-right", variance < 0 && "text-red-500")}>{currencySymbol}{variance.toFixed(2)}</TableCell>
                <TableCell>
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteLine(line.id)}><Trash2 className="w-4 h-4 text-[var(--fg-muted)] hover:text-red-500"/></Button>
                </TableCell>
            </TableRow>
        );
    };

    if (isLoading) return <div className="flex justify-center items-center h-full"><Loader2 className="w-8 h-8 animate-spin" /></div>;

    return (
        <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 bg-[var(--bg)] min-h-screen p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-[var(--fg)]">{t('budget_title') || 'Budget'}</h1>
                    <p className="text-[var(--fg-muted)] mt-1">{t('budget_description') || 'Manage your project budget and expenses'}</p>
                </div>
                <div className="flex items-center gap-2">
                    {openDropdowns.size > 0 && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={closeAllDropdowns}
                            className="bg-[var(--surface-1)] border-[var(--line)] text-[var(--fg-muted)] hover:bg-[var(--surface-2)]"
                        >
                            <X className="w-4 h-4 mr-1" />
                            {t('close_all') || 'Close All'}
                        </Button>
                    )}
                    <BudgetSettingsModal budget={budget} onSave={handleSaveSettings}>
                        <Button variant="outline" className="bg-[var(--surface-2)] hover:bg-[var(--line)] text-[var(--fg)] border-[var(--line)]"><Edit className="w-4 h-4 mr-2"/>{t('settings') || 'Settings'}</Button>
                    </BudgetSettingsModal>
                    <Button onClick={handleGenerateFromBreakdown} disabled={isGenerating || !project?.script_content} className="bg-[var(--surface-2)] hover:bg-[var(--line)] text-[var(--fg)] border-[var(--line)]">
                        {isGenerating ? <Loader2 className="w-4 h-4 mr-2 animate-spin"/> : <Sparkles className="w-4 h-4 mr-2" />}
                        {t('generate_from_breakdown')}
                    </Button>
                    <Button onClick={handleExport} disabled={isExporting} className="bg-[var(--accent)] text-white hover:opacity-90">
                        {isExporting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Download className="w-4 h-4 mr-2" />}
                        {t('export_pdf') || 'Export PDF'}
                    </Button>
                </div>
            </div>

            <div className="space-y-6">
                {Object.entries(sectionsData).map(([sectionId, section]) => {
                    const sectionTotal = section.accounts.reduce((sum, acc) => sum + acc.total, 0);

                    return (
                        <Card key={sectionId} className="bg-[var(--surface-1)] border-[var(--line)] shadow-[var(--shadow-card)]">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg text-[var(--fg)] flex items-center justify-between">
                                    {section.title}
                                    <span className="text-sm text-[var(--fg-muted)] font-normal">
                                        {currencySymbol}{sectionTotal.toFixed(2)}
                                    </span>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {section.accounts.map(account => (
                                    <div key={account.id} className="dropdown-container">
                                        <div 
                                            className="flex items-center justify-between p-3 rounded-lg bg-[var(--surface-2)] cursor-pointer hover:bg-[var(--surface-1)] transition-colors"
                                            onClick={(e) => { e.stopPropagation(); toggleDropdown(account.id); }}
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className="text-sm text-[var(--fg-muted)] font-mono">{account.code}</span>
                                                <span className="font-medium text-[var(--fg)]">{account.name}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-semibold text-[var(--fg)]">
                                                    {currencySymbol}{account.total.toFixed(2)}
                                                </span>
                                                {openDropdowns.has(account.id) ? 
                                                    <ChevronUp className="w-4 h-4 text-[var(--fg-muted)]" /> : 
                                                    <ChevronDown className="w-4 h-4 text-[var(--fg-muted)]" />
                                                }
                                            </div>
                                        </div>
                                        
                                        {openDropdowns.has(account.id) && (
                                            <div className="mt-2 space-y-2 pl-4">
                                                <Table>
                                                    <TableHeader>
                                                        <TableRow className="text-xs font-semibold text-[var(--fg-muted)] bg-[var(--surface-2)] hover:bg-[var(--surface-2)] sticky top-0 z-10">
                                                            <TableHead className="p-2 pl-12">{t('line_label')}</TableHead>
                                                            <TableHead className="p-2 text-center">{t('qty')}</TableHead>
                                                            <TableHead className="p-2">{t('unit')}</TableHead>
                                                            <TableHead className="p-2 text-right">{t('rate')}</TableHead>
                                                            <TableHead className="p-2 text-right">{t('estimated')}</TableHead>
                                                            <TableHead className="p-2 text-right">{t('actual')}</TableHead>
                                                            <TableHead className="p-2 text-right">{t('paid')}</TableHead>
                                                            <TableHead className="p-2 text-right">{t('payable')}</TableHead>
                                                            <TableHead className="p-2 text-right">{t('variance')}</TableHead>
                                                            <TableHead className="p-2"></TableHead>
                                                        </TableRow>
                                                    </TableHeader>
                                                    <TableBody>
                                                        {budgetLines
                                                            .filter(l => l.budget_account_id === account.id)
                                                            .map(line => renderLine(line))
                                                        }
                                                        <TableRow>
                                                            <TableCell colSpan={10} className="py-1 pl-12">
                                                                <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); handleAddLine(account.id); }} className="text-[var(--accent)] hover:text-[var(--accent)] hover:bg-[var(--accent)]/10">
                                                                    <Plus className="w-4 h-4 mr-2"/>
                                                                    {t('add_line_item')}
                                                                </Button>
                                                            </TableCell>
                                                        </TableRow>
                                                    </TableBody>
                                                </Table>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            <div className="mt-8 p-4 border border-[var(--line)] rounded-lg bg-[var(--surface-1)]">
                 <h3 className="text-lg font-semibold mb-4 text-[var(--fg)]">{t('grand_total')}</h3>
                 <div className="space-y-2 text-sm text-[var(--fg-muted)]">
                    <div className="flex justify-between"><span>{t('subtotal')}</span><span className="text-[var(--fg)]">{currencySymbol}{grandTotals.subtotal.toFixed(2)}</span></div>
                    <div className="flex justify-between"><span>{t('bond_fee')} ({budget?.bond_fee_pct || 0}%)</span><span className="text-[var(--fg)]">{currencySymbol}{grandTotals.bondFee.toFixed(2)}</span></div>
                    <div className="flex justify-between"><span>{t('contingency')} ({budget?.contingency_pct || 0}%)</span><span className="text-[var(--fg)]">{currencySymbol}{grandTotals.contingency.toFixed(2)}</span></div>
                    <div className="flex justify-between font-bold text-base mt-2 pt-2 border-t border-[var(--line)] text-[var(--fg)]"><span>{t('grand_total')}</span><span>{currencySymbol}{grandTotals.grandTotal.toFixed(2)}</span></div>
                 </div>
            </div>
        </div>
    );
};

export default BudgetEditor;
