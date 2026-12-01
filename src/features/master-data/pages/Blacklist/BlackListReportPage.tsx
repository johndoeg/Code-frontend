import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '@/shared/api/axiosInstance';
import { alertFillField, showAlert } from '@/helpers/AlertDialog';
import Pagination from '@/helpers/Pagination';
import { DEFAULT_PAGE_LIMIT } from '@/shared/constants/DefaultValue';
import AsOfDatePicker from '@/shared/components/AsOfDatePickerComponent';

const toISO = (d: Date): string => {
	const mm = String(d.getMonth() + 1).padStart(2, '0');
	const dd = String(d.getDate()).padStart(2, '0');
	return `${d.getFullYear()}-${mm}-${dd}`;
};

type SearchBy = '' | '1' | '2' | '3';

const dateFieldClass =
	'text-[var(--app-text)] [&_label]:!text-[var(--app-text)] [&_input]:!bg-white [&_input]:!text-slate-900 [&_input]:![color-scheme:light]';

interface ReasonOption {
	VALUE: string;
	DESC_VALUE: string;
}

interface BlacklistRow {
	no: number;
	name: string;
	customer_no: string;
	address: string;
	identitas: string;
	phone: string;
	reason: string;
	create_user: string;
	create_date: string;
	status: 'Active' | 'Deleted';
	delete_by: string;
	attachment: string | null;
	lessee_type: string;
}

interface PreviewResponse {
	data: BlacklistRow[];
	page: number;
	page_size: number;
	total: number;
	total_pages: number;
	search_desc: string;
	view_desc: string;
	as_of: string;
}

const PAGE_SIZE = DEFAULT_PAGE_LIMIT;
const PRINT_PAGE_SIZE = 200;

type ReportParams = ReturnType<typeof makeParams>;

const makeParams = (asOf: Date, searchBy: SearchBy, searchByText: string, reasonCat: string, existing: boolean, deleted: boolean) => ({
	as_of: toISO(asOf),
	searchby: searchBy,
	searchbytext: searchBy === '3' ? '' : searchByText,
	reason_cat: searchBy === '3' ? reasonCat : '',
	existing: existing ? 'existing' : '',
	deleted: deleted ? 'deleted' : '',
});

const fmtAsOf = (d: Date) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

const BlacklistReportPage: React.FC = () => {
	const [asOf, setAsOf] = useState<Date>(new Date());
	const [searchBy, setSearchBy] = useState<SearchBy>('');
	const [searchByText, setSearchByText] = useState('');
	const [reasonCat, setReasonCat] = useState('');
	const [reasons, setReasons] = useState<ReasonOption[]>([]);
	const [existing, setExisting] = useState(false);
	const [deleted, setDeleted] = useState(false);

	const [results, setResults] = useState<BlacklistRow[]>([]);
	const [searchDesc, setSearchDesc] = useState('');
	const [viewDesc, setViewDesc] = useState('');
	const [page, setPage] = useState(1);
	const [totalPages, setTotalPages] = useState(1);
	const [total, setTotal] = useState(0);
	const [hasSearched, setHasSearched] = useState(false);

	const [loading, setLoading] = useState(false);
	const [exportingExcel, setExportingExcel] = useState(false);
	const [exportingWord, setExportingWord] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [printing, setPrinting] = useState(false);
	const [printRows, setPrintRows] = useState<BlacklistRow[] | null>(null);
	const [appliedAsOf, setAppliedAsOf] = useState<Date>(new Date());
	const appliedParamsRef = useRef<ReportParams | null>(null);

	useEffect(() => {
		if (!printRows) return;
		const done = () => setPrintRows(null);
		window.addEventListener('afterprint', done, { once: true });
		const timer = window.setTimeout(() => window.print(), 50);
		return () => {
			window.clearTimeout(timer);
			window.removeEventListener('afterprint', done);
		};
	}, [printRows]);

	useEffect(() => {
		const loadReasons = async () => {
			try {
				const response = await api.get('/MasterData/blacklist-report/reasons');
				setReasons(response.data);
			} catch (err) {
				console.error('Failed to load reason categories:', err);
			}
		};
		loadReasons();
	}, []);

	const buildParams = (targetPage: number) => ({
		...makeParams(asOf, searchBy, searchByText, reasonCat, existing, deleted),
		page: targetPage,
		page_size: PAGE_SIZE,
	});

	const handlePreview = async (targetPage: number = 1) => {
		if (!asOf) {
			alertFillField('Please fill the As Of date first.');
			return;
		}

		const base = targetPage === 1 || !appliedParamsRef.current
			? makeParams(asOf, searchBy, searchByText, reasonCat, existing, deleted)
			: appliedParamsRef.current;

		setLoading(true);
		setError(null);

		try {
			const response = await api.get<PreviewResponse>('/MasterData/blacklist-report/preview', {
				params: { ...base, page: targetPage, page_size: PAGE_SIZE },
			});
			if (targetPage === 1 || !appliedParamsRef.current) {
				appliedParamsRef.current = base;
				setAppliedAsOf(asOf);
			}

			setResults(response.data.data);
			setSearchDesc(response.data.search_desc);
			setViewDesc(response.data.view_desc);
			setPage(response.data.page);
			setTotalPages(response.data.total_pages);
			setTotal(response.data.total);
			setHasSearched(true);
		} catch (err) {
			console.error('Preview error:', err);
			setError('Failed to load preview. Please try again.');
		} finally {
			setLoading(false);
		}
	};

	const handlePrint = async () => {
		const base = appliedParamsRef.current;
		if (!base || total === 0) {
			showAlert('Please preview the data first.', { variant: "warning" });
			return;
		}

		setPrinting(true);
		setError(null);
		try {
			const all: BlacklistRow[] = [];
			let current = 1;
			let pages = 1;
			do {
				const { data } = await api.get<PreviewResponse>('/MasterData/blacklist-report/preview', {
					params: { ...base, page: current, page_size: PRINT_PAGE_SIZE },
				});
				all.push(...data.data);
				pages = data.total_pages;
				current += 1;
			} while (current <= pages);
			setPrintRows(all);
		} catch (err) {
			console.error('Print error:', err);
			setError('Failed to load data for printing. Please try again.');
		} finally {
			setPrinting(false);
		}
	};

	const renderTable = (rows: BlacklistRow[]) => (
		<table className="w-full text-sm border-collapse">
			<colgroup>
				<col style={{ width: '4%' }} />
				<col style={{ width: '12%' }} />
				<col style={{ width: '9%' }} />
				<col style={{ width: '16%' }} />
				<col style={{ width: '8%' }} />
				<col style={{ width: '9%' }} />
				<col style={{ width: '8%' }} />
				<col style={{ width: '7%' }} />
				<col style={{ width: '7%' }} />
				<col style={{ width: '6%' }} />
				<col style={{ width: '7%' }} />
				<col style={{ width: '7%' }} />
			</colgroup>
			<thead>
				<tr className="bg-[var(--app-surface-alt)] text-[var(--app-text)]">
					{['No', 'Customer Name', 'Customer Number', 'Address', 'No Identitas', 'Phone', 'Reason',
						'Create By', 'Create Date', 'Status', 'Delete By', 'Attachment'].map((h) => (
						<th key={h} className="border border-[var(--app-border)] px-2 py-2 whitespace-nowrap">{h}</th>
					))}
				</tr>
			</thead>
			<tbody>
				{rows.length === 0 ? (
					<tr>
						<td colSpan={12} className="border border-[var(--app-border)] px-2 py-4 text-center text-red-600 font-medium">
							Data Not Found
						</td>
					</tr>
				) : (
					rows.map((row, idx) => (
						<tr
							key={`${row.customer_no}-${row.no}`}
							className={idx % 2 === 0 ? 'bg-[var(--app-surface)]' : 'bg-[var(--app-card)]'}
						>
							<td className="border border-[var(--app-border)] px-2 py-1 text-center">{row.no}</td>
							<td className="border border-[var(--app-border)] px-2 py-1">{row.name}</td>
							<td className="border border-[var(--app-border)] px-2 py-1">{row.customer_no}</td>
							<td className="border border-[var(--app-border)] px-2 py-1">{row.address}</td>
							<td className="border border-[var(--app-border)] px-2 py-1">{row.identitas}</td>
							<td className="border border-[var(--app-border)] px-2 py-1">{row.phone}</td>
							<td className="border border-[var(--app-border)] px-2 py-1">{row.reason}</td>
							<td className="border border-[var(--app-border)] px-2 py-1">{row.create_user}</td>
							<td className="border border-[var(--app-border)] px-2 py-1 whitespace-nowrap">{row.create_date}</td>
							<td className="border border-[var(--app-border)] px-2 py-1 text-center">
								<span
									className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
										row.status === 'Deleted'
											? 'bg-red-100 text-red-700'
											: 'bg-green-100 text-green-700'
									}`}
								>
									{row.status}
								</span>
							</td>
							<td className="border border-[var(--app-border)] px-2 py-1 text-center">{row.delete_by}</td>
							<td className="border border-[var(--app-border)] px-2 py-1">{row.attachment ?? '-'}</td>
						</tr>
					))
				)}
			</tbody>
		</table>
	);

	const renderHeader = () => (
		<>
			<h2 className="text-xl font-bold text-[var(--app-text)] text-center">
				BLACKLIST REPORT
			</h2>
			<p className="text-center text-sm text-[var(--app-text)] mb-4">
				As of {fmtAsOf(appliedAsOf)}
			</p>
			<div className="text-sm text-[var(--app-text)] mb-4 space-y-1">
				<p><span className="font-medium text-[var(--app-text)]">Branch:</span> Consolidate</p>
				<p><span className="font-medium text-[var(--app-text)]">Search by:</span> {searchDesc}</p>
				<p><span className="font-medium text-[var(--app-text)]">View:</span> {viewDesc}</p>
			</div>
		</>
	);

	const handleExport = async (kind: 'excel' | 'word') => {
		if (!asOf) {
			alertFillField('Please fill the As Of date first.');
			return;
		}

		const setBusy = kind === 'excel' ? setExportingExcel : setExportingWord;
		setBusy(true);
		setError(null);

		try {
			const response = await api.get(`/MasterData/blacklist-report/${kind}`, {
				params: buildParams(1),
				responseType: 'blob',
			});

			const mime = kind === 'excel'
				? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
				: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
			const ext = kind === 'excel' ? 'xlsx' : 'docx';

			const blob = new Blob([response.data], { type: mime });
			const url = URL.createObjectURL(blob);
			const anchor = document.createElement('a');
			anchor.href = url;
			anchor.download = `BlacklistReport_${toISO(asOf)}.${ext}`;
			anchor.click();
			URL.revokeObjectURL(url);
		} catch (err) {
			console.error('Export error:', err);
			setError('Failed to export. Please try again.');
		} finally {
			setBusy(false);
		}
	};

	const handleSearchByChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
		const value = e.target.value as SearchBy;
		setSearchBy(value);
		setSearchByText('');
		setReasonCat('');
	};

	return (
		<div className="min-h-screen bg-gradient-to-br from-[var(--app-surface)] to-[var(--app-surface-alt)] p-4 md:p-6">
			<style>{`
				@page {
					size: landscape;
					margin: 10mm;
				}
				@media screen {
					#blacklist-print-root { display: none; }
				}
				@media print {
					html, body {
						height: auto !important;
						overflow: visible !important;
						background: #ffffff !important;
					}
					body > *:not(#blacklist-print-root) { display: none !important; }
					#blacklist-print-root {
						display: block !important;
						color: #000000;
						background: #ffffff;
					}
					#blacklist-print-root table {
						width: 100% !important;
						table-layout: fixed;
						border-collapse: collapse;
						font-size: 8px;
					}
					#blacklist-print-root thead { display: table-header-group; }
					#blacklist-print-root tr { page-break-inside: avoid; break-inside: avoid; }
					#blacklist-print-root th,
					#blacklist-print-root td {
						padding: 2px 3px !important;
						border: 1px solid #000000 !important;
						white-space: normal !important;
						word-break: break-word;
						overflow-wrap: break-word;
					}
				}
			`}</style>
			<div className="max-w-full mx-auto">
				<div className="bg-[var(--app-card)] text-[var(--app-text)] rounded-2xl shadow-lg p-6 mb-6 print:hidden">
					<div className="mb-6">
						<h1 className="text-2xl md:text-3xl font-bold text-[var(--app-text)]">
							Blacklist Report
						</h1>
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
						<div>
							<label className="block text-sm font-medium text-[var(--app-text)] mb-1">
								Branch
							</label>
							<div className="px-3 py-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] text-[var(--app-text)] text-sm">
								Consolidate
							</div>
						</div>

						<div className={dateFieldClass}>
							<AsOfDatePicker
								format="DD-MM-YYYY"
								placeholder="dd-mm-yyyy"
								label="As Of"
								value={asOf}
								onChange={(date) => { if (date) setAsOf(date); }}
								required
							/>
						</div>
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
						<div>
							<label className="block text-sm font-medium text-[var(--app-text)] mb-1">
								Search by
							</label>
							<select
								value={searchBy}
								onChange={handleSearchByChange}
								className="w-full px-3 py-2 rounded-lg border border-[var(--app-border)] bg-white text-slate-900 text-sm
								           focus:outline-none focus:ring-2 focus:ring-emerald-500"
							>
								<option value="" className="bg-white text-slate-900">Select</option>
								<option value="1" className="bg-white text-slate-900">Customer No</option>
								<option value="2" className="bg-white text-slate-900">Customer Name</option>
								<option value="3" className="bg-white text-slate-900">Reason</option>
							</select>
						</div>

						<div>
							<label className="block text-sm font-medium text-[var(--app-text)] mb-1">
								{searchBy === '3' ? 'Reason' : 'Keyword'}
							</label>
							{searchBy === '3' ? (
								<select
									value={reasonCat}
									onChange={(e) => setReasonCat(e.target.value)}
									className="w-full px-3 py-2 rounded-lg border border-[var(--app-border)] bg-white text-slate-900 text-sm
									           focus:outline-none focus:ring-2 focus:ring-emerald-500"
								>
									<option value="" className="bg-white text-slate-900">Select</option>
									{reasons.map((r) => (
										<option key={r.VALUE} value={r.VALUE} className="bg-white text-slate-900">
											{r.DESC_VALUE}
										</option>
									))}
								</select>
							) : (
								<div className="relative">
									<input
										type="text"
										value={searchByText}
										onChange={(e) => setSearchByText(e.target.value)}
										disabled={searchBy === ''}
										placeholder={searchBy === '' ? 'Choose "Search by" first' : ''}
										className="w-full pl-3 pr-10 py-2 rounded-lg border border-[var(--app-border)] bg-white text-slate-900 placeholder:text-slate-400 text-sm
										           focus:outline-none focus:ring-2 focus:ring-emerald-500
										           disabled:bg-slate-100 disabled:text-slate-500"
									/>
									{searchByText && (
										<button
											type="button"
											onClick={() => setSearchByText('')}
											aria-label="Clear keyword"
											className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5
											           text-slate-500 hover:bg-slate-100 hover:text-slate-900"
										>
											<svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
												<path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
											</svg>
										</button>
									)}
								</div>
							)}
						</div>
					</div>

					<div className="mb-6">
						<label className="block text-sm font-medium text-[var(--app-text)] mb-2">
							View
						</label>
						<div className="flex flex-wrap gap-6">
							<label className="flex items-center gap-2 text-sm text-[var(--app-text)]">
								<input
									type="checkbox"
									checked={existing}
									onChange={(e) => setExisting(e.target.checked)}
									className="h-4 w-4 rounded border-[var(--app-border)] text-emerald-600"
								/>
								Existing in blacklist report
							</label>
							<label className="flex items-center gap-2 text-sm text-[var(--app-text)]">
								<input
									type="checkbox"
									checked={deleted}
									onChange={(e) => setDeleted(e.target.checked)}
									className="h-4 w-4 rounded border-[var(--app-border)] text-emerald-600"
								/>
								Data deleted from blacklist report
							</label>
						</div>
					</div>

					{error && (
						<div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
							{error}
						</div>
					)}

					<div className="flex flex-wrap gap-2">
						<button
							onClick={() => handlePreview(1)}
							disabled={loading}
							className="bg-gradient-to-r from-blue-600 to-indigo-700
							           hover:from-blue-700 hover:to-indigo-800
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
									Loading…
								</>
							) : (
								'Preview'
							)}
						</button>

						<button
							onClick={handlePrint}
							disabled={!hasSearched || total === 0 || printing}
							className="bg-[var(--app-card)] border border-[var(--app-border)] text-[var(--app-text)]
							           hover:bg-[var(--app-surface)] px-4 py-2 text-sm rounded-lg font-medium
							           shadow-sm transition-all disabled:opacity-60"
						>
							{printing ? 'Preparing…' : 'Print'}
						</button>

						<button
							onClick={() => handleExport('excel')}
							disabled={exportingExcel}
							className="bg-gradient-to-r from-green-600 to-emerald-700
							           hover:from-green-700 hover:to-emerald-800
							           text-white px-4 py-2 text-sm rounded-lg font-medium
							           shadow-md hover:shadow-lg transition-all disabled:opacity-60"
						>
							{exportingExcel ? 'Exporting…' : 'Export to Excel'}
						</button>
					</div>
				</div>

				{hasSearched && (
					<div className="bg-[var(--app-card)] text-[var(--app-text)] rounded-2xl shadow-lg p-6">
						{renderHeader()}

						<div className="overflow-x-auto">
							{renderTable(results)}
						</div>

						{!loading && total > 0 && (
							<Pagination
								page={page}
								totalPages={totalPages}
								onPageChange={(newPage) => handlePreview(newPage)}
								totalItems={total}
								itemsPerPage={PAGE_SIZE}
								className="mt-6"
							/>
						)}
					</div>
				)}
			</div>

			{printRows && createPortal(
				<div id="blacklist-print-root">
					{renderHeader()}
					{renderTable(printRows)}
				</div>,
				document.body
			)}
		</div>
	);
};

export default BlacklistReportPage;