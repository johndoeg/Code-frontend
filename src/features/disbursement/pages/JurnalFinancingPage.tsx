import React, { useState } from 'react';
import api from '@/shared/api/axiosInstance';
import AsOfDatePicker from '@/shared/components/AsOfDatePickerComponent';
import { alertFillField, showAlert } from '@/helpers/AlertDialog';

const toISO = (d: Date): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

const dateFieldClass =
    'text-[var(--app-text)] [&_label]:!text-[var(--app-text)] [&_input]:!bg-white [&_input]:!text-slate-900 [&_input]:![color-scheme:light]';

const JurnalFinancingPage: React.FC = () => {
    const [dateFrom, setDateFrom] = useState<Date>(new Date());
    const [dateTo, setDateTo] = useState<Date>(new Date());
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleExportExcel = async () => {
        if (!dateFrom || !dateTo) {
            alertFillField('Please fill in both dates.');
            return;
        }

        if (dateFrom > dateTo) {
            showAlert('Date From cannot be later than Date To.', { variant: 'warning' });
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const response = await api.get('/JurnalFinancing/excel', {
                params: { date_from: toISO(dateFrom), date_to: toISO(dateTo) },
                responseType: 'blob',
            });

            const blob = new Blob([response.data], {
                type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = `Jurnal_Financing_${toISO(dateFrom)}_${toISO(dateTo)}.xlsx`;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error('Export error:', err);
            setError('Failed to export. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleDateFromChange = (date: Date | null) => {
        if (!date) return;
        setDateFrom(date);
        if (date > dateTo) setDateTo(date);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-[var(--app-surface)] to-[var(--app-surface-alt)] p-4 md:p-6">
            <div className="max-w-full mx-auto">
                <div className="bg-[var(--app-card)] text-[var(--app-text)] rounded-2xl shadow-lg p-6 mb-6">

                    <div className="mb-6">
                        <h1 className="text-2xl md:text-3xl font-bold text-[var(--app-text)]">
                            Jurnal Financing
                        </h1>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                        <div className={dateFieldClass}>
                            <AsOfDatePicker
                                label="Disbursement Date From"
                                value={dateFrom}
                                onChange={handleDateFromChange}
                                maxDate={dateTo}
                                required
                            />
                        </div>

                        <div className={dateFieldClass}>
                            <AsOfDatePicker
                                label="Disbursement Date To"
                                value={dateTo}
                                onChange={(date) => { if (date) setDateTo(date); }}
                                minDate={dateFrom}
                                required
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                            {error}
                        </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={handleExportExcel}
                            disabled={loading}
                            className="bg-gradient-to-r from-green-600 to-emerald-700
                                       hover:from-green-700 hover:to-emerald-800
                                       text-white px-4 py-2 text-sm rounded-lg font-medium
                                       shadow-md hover:shadow-lg transition-all disabled:opacity-60
                                       flex items-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10"
                                            stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor"
                                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962
                                                 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                    Exporting…
                                </>
                            ) : (
                                'Export to Excel'
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default JurnalFinancingPage;