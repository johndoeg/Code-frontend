import React, { useState, useEffect, useCallback } from 'react';
import api from '@/shared/api/axiosInstance';
import Pagination from '@/helpers/Pagination';
import { DEFAULT_PAGE_LIMIT } from '@/shared/constants/DefaultValue';
import { filenameFromDisposition } from '@/shared/utils/helpers';
import { alertFillField, showAlert } from '@/helpers/AlertDialog';
import PrintPreview, { PRINT_TD, PRINT_TH } from '@/helpers/PrintPreview';

interface Branch {
	branchCd: string;
	cityName: string;
	branchName: string;
}

interface SalesRecord {
	no: number;
	salesNo: string;
	name: string;
	address: string;
	accNo: string;
	bankName: string;
	bankBranch: string;
	npwpNo: string;
	status: string;
}

const todayShort = () =>
	new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });

interface PrintReport {
	records: SalesRecord[];
	printBy: string;
	printDate: string;
	branchName: string;
}

const PRINT_COLUMNS: { label: string; width: string }[] = [
	{ label: 'No.', width: '5%' },
	{ label: 'Sales No.', width: '10%' },
	{ label: 'Name', width: '15%' },
	{ label: 'Address', width: '25%' },
	{ label: 'Acc No.', width: '10%' },
	{ label: 'Bank', width: '10%' },
	{ label: 'Bank Branch', width: '10%' },
	{ label: 'NPWP', width: '10%' },
	{ label: 'Status', width: '5%' },
];

function SalesPrintPreview({ report, onClose }: { report: PrintReport; onClose: () => void }) {
	const center: React.CSSProperties = { ...PRINT_TD, textAlign: 'center' };
	return (
		<PrintPreview label="List of Sales" onClose={onClose}>
			<div style={{ textAlign: 'center', fontSize: 16, letterSpacing: '0.2em', fontWeight: 'bold' }}>
				List of Sales
			</div>
			<div style={{ textAlign: 'center', marginBottom: 8 }}>
				Branch : {report.branchName}
				<br />
				Print By - Date : {report.printBy} - {report.printDate}
			</div>

			<table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
				<colgroup>
					{PRINT_COLUMNS.map((c) => (
						<col key={c.label} style={{ width: c.width }} />
					))}
				</colgroup>
				<thead>
					<tr>
						{PRINT_COLUMNS.map((c) => (
							<th key={c.label} style={PRINT_TH}>{c.label}</th>
						))}
					</tr>
				</thead>
				<tbody>
					{report.records.length === 0 ? (
						<tr>
							<td colSpan={PRINT_COLUMNS.length} style={{ ...center, color: '#EE0000', fontSize: 16 }}>
								Data Not Found..
							</td>
						</tr>
					) : (
						report.records.map((r, idx) => (
							<tr key={`${r.salesNo}-${idx}`}>
								<td style={center}>{r.no}</td>
								<td style={PRINT_TD}>{r.salesNo}</td>
								<td style={PRINT_TD}>{r.name}</td>
								<td style={PRINT_TD}>{r.address || '-'}</td>
								<td style={PRINT_TD}>{r.accNo || '-'}</td>
								<td style={PRINT_TD}>{r.bankName || '-'}</td>
								<td style={PRINT_TD}>{r.bankBranch || '-'}</td>
								<td style={PRINT_TD}>{r.npwpNo || '-'}</td>
								<td style={center}>{r.status}</td>
							</tr>
						))
					)}
				</tbody>
			</table>
		</PrintPreview>
	);
}

const Spinner: React.FC = () => (
	<svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
		<circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
		<path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
	</svg>
);

const ListOfSalesPage: React.FC = () => {
	const [branches, setBranches] = useState<Branch[]>([]);
	const [selectedBranch, setSelectedBranch] = useState<string>('');
	const [activeBranch, setActiveBranch] = useState<string>('');
	const [records, setRecords] = useState<SalesRecord[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [page, setPage] = useState(1);
	const [total, setTotal] = useState(0);
	const [printing, setPrinting] = useState(false);
	const [exporting, setExporting] = useState(false);
	const [printReport, setPrintReport] = useState<PrintReport | null>(null);
	const limit = DEFAULT_PAGE_LIMIT;

	useEffect(() => {
		const fetchBranches = async () => {
			try {
				const response = await api.get(`/MasterData/branches`);
				const list: Branch[] = Array.isArray(response.data) ? response.data : [];
				setBranches(
					[...list].sort((a, b) =>
						String(a.branchCd ?? '').localeCompare(String(b.branchCd ?? ''), undefined, { numeric: true }),
					),
				);
			} catch (err) {
				console.error('Failed to load branches:', err);
				setError('Failed to load branch list');
			}
		};
		fetchBranches();
	}, []);

	const fetchSalesRecords = useCallback(async () => {
		if (!activeBranch) {
			setRecords([]);
			setTotal(0);
			return;
		}

		setLoading(true);
		setError(null);
		try {
			const response = await api.get(`/MasterData/sales-list`, {
				params: { branch_cd: activeBranch, page, limit },
			});
			setRecords(response.data.data || []);
			setTotal(response.data.total || 0);
		} catch (err) {
			console.error('Failed to load sales records:', err);
			setError('Failed to load sales records. Please try again.');
			setRecords([]);
			setTotal(0);
		} finally {
			setLoading(false);
		}
	}, [activeBranch, page, limit]);

	useEffect(() => {
		fetchSalesRecords();
	}, [fetchSalesRecords]);

	const handlePreview = () => {
		if (!selectedBranch.trim()) {
			alertFillField('Please select a branch');
			return;
		}
		setPage(1);
		setActiveBranch(selectedBranch);
	};

	const handleClearBranch = () => {
		setSelectedBranch('');
		setActiveBranch('');
		setRecords([]);
		setTotal(0);
		setPage(1);
		setError(null);
	};

	const handleKeyPress = (e: React.KeyboardEvent) => {
		if (e.key === 'Enter') handlePreview();
	};

	const handlePrint = async () => {
		if (!selectedBranch.trim()) {
			alertFillField('Please select a branch');
			return;
		}

		setPrinting(true);
		try {
			const { data } = await api.get('/MasterData/sales-list/print', {
				params: { branch_cd: selectedBranch },
			});
			if (!data.success) {
				showAlert(data.message || 'Failed to load print data', { variant: 'error' });
				return;
			}

			const branchName = selectedBranch === '000'
				? 'Consolidate'
				: branches.find(b => b.branchCd === selectedBranch)?.branchName ?? selectedBranch;

			setPrintReport({
				records: data.records || [],
				printBy: data.printBy || '',
				printDate: todayShort(),
				branchName,
			});
		} catch (err) {
			console.error('Failed to load print data:', err);
			showAlert('Failed to load print data. Please try again.', { variant: 'error' });
		} finally {
			setPrinting(false);
		}
	};

	const closePrint = useCallback(() => setPrintReport(null), []);

	const handleExportExcel = async () => {
		if (!selectedBranch.trim()) {
			alertFillField('Please select a branch');
			return;
		}
		setExporting(true);
		try {
			const res = await api.get('/MasterData/sales-list/excel', {
				params: { branch_cd: selectedBranch },
				responseType: 'blob',
			});
			const blob = new Blob([res.data], {
				type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			});
			const url = window.URL.createObjectURL(blob);
			const link = document.createElement('a');
			link.href = url;
			link.download = filenameFromDisposition(res.headers['content-disposition'], 'List_of_Sales.xlsx');
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
			window.URL.revokeObjectURL(url);
		} catch (err) {
			console.error('Failed to export sales list:', err);
			showAlert('Failed to export. Please try again.', { variant: 'error' });
		} finally {
			setExporting(false);
		}
	};

	const totalPages = Math.ceil(total / limit);
	const noBranchSelected = !selectedBranch.trim();

	return (
		<div className="min-h-screen bg-gradient-to-br from-[var(--app-surface)] to-[var(--app-surface-alt)] p-4 md:p-6">
			<div className="max-w-full mx-auto">
				<div className="bg-[var(--app-card)] text-[var(--app-text)] rounded-2xl shadow-lg p-6 mb-6">
					<div className="mb-6 flex items-center justify-between">
						<h1 className="text-2xl md:text-3xl font-bold text-[var(--app-text)]">List of Sales</h1>
						{activeBranch && total > 0 && (
							<span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
								Total: {total}
							</span>
						)}
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 md:items-end">
						<div>
							<label htmlFor="branch_cd" className="block text-sm font-medium text-[var(--app-text)] mb-1">
								Branch
							</label>
							<div className="relative">
								<select
									id="branch_cd"
									value={selectedBranch}
									onChange={(e) => setSelectedBranch(e.target.value)}
									onKeyDown={handleKeyPress}
									className="w-full h-11 pl-4 pr-14 bg-white text-slate-900 border border-[var(--app-border)] rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
								>
									<option value="" className="bg-white text-slate-900">Select</option>
									{branches.map((branch) => (
										<option key={branch.branchCd} value={branch.branchCd} className="bg-white text-slate-900">
											{branch.branchName}
										</option>
									))}
								</select>
								{selectedBranch && (
									<button
										type="button"
										onClick={handleClearBranch}
										aria-label="Clear branch"
										className="absolute right-8 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
									>
										<svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
											<path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
										</svg>
									</button>
								)}
							</div>
						</div>

						<div className="flex flex-wrap items-center gap-2.5">
							<button
								onClick={handlePreview}
								disabled={noBranchSelected || loading}
								title={noBranchSelected ? "Select a branch first" : undefined}
								className="inline-flex items-center gap-2 h-11 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-700 px-5 text-sm font-medium text-white shadow-md transition-all hover:from-blue-700 hover:to-indigo-800 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:from-blue-600 disabled:hover:to-indigo-700"
							>
								{loading ? <Spinner /> : (
									<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
									</svg>
								)}
								{loading ? "Loading…" : "Preview"}
							</button>

							<button
								onClick={handlePrint}
								disabled={noBranchSelected || printing}
								title={noBranchSelected ? "Select a branch first" : undefined}
								className="inline-flex items-center gap-2 h-11 rounded-lg border border-[var(--app-border)] bg-[var(--app-card)] px-4 text-sm font-medium text-[var(--app-text)] shadow-sm transition-colors hover:bg-[var(--app-surface)] focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[var(--app-card)]"
							>
								{printing ? <Spinner /> : (
									<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
									</svg>
								)}
								{printing ? "Preparing…" : "Print"}
							</button>

							<button
								onClick={handleExportExcel}
								disabled={noBranchSelected || exporting}
								title={noBranchSelected ? "Select a branch first" : undefined}
								className="inline-flex items-center gap-2 h-11 rounded-lg border border-emerald-300 bg-emerald-50 px-4 text-sm font-medium text-emerald-700 shadow-sm transition-colors hover:bg-emerald-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-emerald-50"
							>
								{exporting ? <Spinner /> : (
									<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
									</svg>
								)}
								{exporting ? "Exporting…" : "Export to Excel"}
							</button>
						</div>
					</div>

					{error && (
						<div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
							{error}
						</div>
					)}

					<div className="overflow-x-auto rounded-lg border border-[var(--app-border)]">
						<table className="w-full">
							<thead className="bg-gradient-to-r from-[var(--app-surface)] to-[var(--app-surface-alt)]">
								<tr>
									<th className="py-3 px-4 text-left text-xs font-medium text-[var(--app-text)] uppercase tracking-wider w-12">No.</th>
									<th className="py-3 px-4 text-left text-xs font-medium text-[var(--app-text)] uppercase tracking-wider">Sales No.</th>
									<th className="py-3 px-4 text-left text-xs font-medium text-[var(--app-text)] uppercase tracking-wider">Name</th>
									<th className="py-3 px-4 text-left text-xs font-medium text-[var(--app-text)] uppercase tracking-wider">Address</th>
									<th className="py-3 px-4 text-left text-xs font-medium text-[var(--app-text)] uppercase tracking-wider">Acc No.</th>
									<th className="py-3 px-4 text-left text-xs font-medium text-[var(--app-text)] uppercase tracking-wider">Bank</th>
									<th className="py-3 px-4 text-left text-xs font-medium text-[var(--app-text)] uppercase tracking-wider">Bank Branch</th>
									<th className="py-3 px-4 text-left text-xs font-medium text-[var(--app-text)] uppercase tracking-wider">NPWP</th>
									<th className="py-3 px-4 text-left text-xs font-medium text-[var(--app-text)] uppercase tracking-wider">Status</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-[var(--app-border)]">
								{records.length === 0 && !loading ? (
									<tr>
										<td colSpan={9} className="py-10 px-4 text-center text-[var(--app-text)]">
											<div className="flex flex-col items-center justify-center">
												<p className="text-lg"></p>
											</div>
										</td>
									</tr>
								) : (
									<>
										{records.map((record) => (
											<tr
												key={`${record.salesNo}-${record.no}`}
												className={`hover:bg-[var(--app-surface)] transition-colors ${record.no % 2 === 0 ? "bg-[var(--app-card)]" : "bg-[var(--app-surface)]"}`}
											>
												<td className="py-3 px-4 whitespace-nowrap text-sm text-center text-[var(--app-text)]">{record.no}</td>
												<td className="py-3 px-4 whitespace-nowrap text-sm font-medium text-[var(--app-text)]">{record.salesNo}</td>
												<td className="py-3 px-4 whitespace-nowrap text-sm text-[var(--app-text)]">{record.name}</td>
												<td className="py-3 px-4 text-sm text-[var(--app-text)] max-w-xs break-words">{record.address || '-'}</td>
												<td className="py-3 px-4 whitespace-nowrap text-sm text-[var(--app-text)] font-mono">{record.accNo || '-'}</td>
												<td className="py-3 px-4 whitespace-nowrap text-sm text-[var(--app-text)]">{record.bankName || '-'}</td>
												<td className="py-3 px-4 whitespace-nowrap text-sm text-[var(--app-text)]">{record.bankBranch || '-'}</td>
												<td className="py-3 px-4 whitespace-nowrap text-sm text-[var(--app-text)] font-mono">{record.npwpNo || '-'}</td>
												<td className="py-3 px-4 whitespace-nowrap text-sm">
													<span className={`px-2 py-1 rounded-full text-xs font-medium ${record.status === 'Active'
														? 'bg-green-100 text-green-800'
														: 'bg-red-100 text-red-800'}`}>
														{record.status}
													</span>
												</td>
											</tr>
										))}
										{loading && (
											<tr>
												<td colSpan={9} className="py-4 px-4 text-center">
													<div className="flex justify-center text-blue-600">
														<Spinner />
													</div>
												</td>
											</tr>
										)}
									</>
								)}
							</tbody>
						</table>
					</div>

					{!loading && total > 0 && (
						<Pagination
							page={page}
							totalPages={totalPages}
							onPageChange={setPage}
							totalItems={total}
							itemsPerPage={limit}
							className="mt-6"
						/>
					)}
				</div>
			</div>

			{printReport && <SalesPrintPreview report={printReport} onClose={closePrint} />}
		</div>
	);
};

export default ListOfSalesPage;