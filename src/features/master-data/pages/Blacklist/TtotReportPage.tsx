import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import api from '@/shared/api/axiosInstance';
import { alertFillField, showAlert } from '@/helpers/AlertDialog';
import AsOfDatePicker from '@/shared/components/AsOfDatePickerComponent';

const pad = (n: number) => String(n).padStart(2, '0');

const toISO = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const fromISO = (s: string | null): Date | null => {
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? '');
	if (!m) return null;
	const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
	return isNaN(d.getTime()) ? null : d;
};

const dateFieldClass =
	'text-[var(--app-text)] [&_label]:!text-[var(--app-text)] [&_input]:!bg-white [&_input]:!text-slate-900 [&_input]:![color-scheme:light]';

interface TtotRow {
	no: number;
	blacklist_id: string | number;
	name: string;
	alias: string;
	address: string;
}

interface TtotListResponse {
	data: TtotRow[];
	total: number;
	date_from: string;
	date_to: string;
}

const TtotReportPage: React.FC = () => {
	const navigate = useNavigate();
	const location = useLocation();
	const [searchParams] = useSearchParams();
	const menuId = searchParams.get('menu_id') ?? '';

	const backFrom = searchParams.get('ket') === 'back' ? fromISO(searchParams.get('tgl1')) : null;
	const backTo = searchParams.get('ket') === 'back' ? fromISO(searchParams.get('tgl2')) : null;

	const [dateFrom, setDateFrom] = useState<Date>(backFrom ?? new Date());
	const [dateTo, setDateTo] = useState<Date>(backTo ?? new Date());

	const [results, setResults] = useState<TtotRow[]>([]);
	const [hasSearched, setHasSearched] = useState(false);

	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const restoredRef = useRef(false);

	const runSearch = async (from: Date, to: Date) => {
		if (!from || !to) {
			alertFillField('Please fill both dates.');
			return;
		}
		if (from > to) {
			showAlert('Date From cannot be later than Date To.', { variant: "warning" });
			return;
		}

		setLoading(true);
		setError(null);

		try {
			const response = await api.get<TtotListResponse>('/MasterData/ttot-report/list', {
				params: { date_from: toISO(from), date_to: toISO(to) },
			});
			setResults(response.data.data);
			setHasSearched(true);
		} catch (err) {
			console.error('TTOT search error:', err);
			setError('Failed to load data. Please try again.');
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		if (restoredRef.current) return;
		restoredRef.current = true;
		if (backFrom && backTo) runSearch(backFrom, backTo);
	}, []);

	const handleSearch = () => runSearch(dateFrom, dateTo);

	const handlePrint = () => {
		if (results.length === 0) {
			showAlert('Please search first.', { variant: "warning" });
			return;
		}
		window.print();
	};

	const handleViewDetail = (row: TtotRow) => {
		const menuQuery = menuId ? `&menu_id=${encodeURIComponent(menuId)}` : '';
		const returnTo = `${location.pathname}?tgl1=${toISO(dateFrom)}&tgl2=${toISO(dateTo)}&ket=back${menuQuery}`;
		navigate(`/blacklist/${row.blacklist_id}?mode=view&return_to=${encodeURIComponent(returnTo)}${menuQuery}`);
	};

	const handleDateFromChange = (d: Date | null) => {
		if (!d) return;
		setDateFrom(d);
		if (d > dateTo) setDateTo(d);
	};

	return (
		<div className="min-h-screen bg-gradient-to-br from-[var(--app-surface)] to-[var(--app-surface-alt)] p-4 md:p-6">
			<style>{`
				@media print {
					body * { visibility: hidden; }
					#ttot-print-area, #ttot-print-area * { visibility: visible; }
					#ttot-print-area {
						position: absolute;
						inset: 0;
						width: 100%;
						margin: 0;
						padding: 0;
						box-shadow: none;
						border-radius: 0;
					}
					#ttot-print-area .overflow-x-auto { overflow: visible !important; }
					#ttot-print-area table { width: 100% !important; }
					#ttot-print-area th,
					#ttot-print-area td {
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
							List Pelaporan Terduga Teroris dan Organisasi Teroris
						</h1>
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
						<div className={dateFieldClass}>
							<AsOfDatePicker
								label="Periode Dari"
								value={dateFrom}
								onChange={handleDateFromChange}
								maxDate={dateTo}
								required
							/>
						</div>
						<div className={dateFieldClass}>
							<AsOfDatePicker
								label="Periode Sampai"
								value={dateTo}
								onChange={(d) => { if (d) setDateTo(d); }}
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
							onClick={handleSearch}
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
									Searching…
								</>
							) : (
								'Search'
							)}
						</button>

						<button
							onClick={handlePrint}
							disabled={results.length === 0}
							className="bg-[var(--app-card)] border border-[var(--app-border)] text-[var(--app-text)]
							           hover:bg-[var(--app-surface)] px-4 py-2 text-sm rounded-lg font-medium
							           shadow-sm transition-all disabled:opacity-60"
						>
							Print
						</button>
					</div>
				</div>

				{hasSearched && (
					<div id="ttot-print-area" className="bg-[var(--app-card)] text-[var(--app-text)] rounded-2xl shadow-lg p-6">
						<h2 className="text-xl font-bold text-[var(--app-text)] text-center">
							LIST PELAPORAN TERDUGA TERORIS DAN ORGANISASI TERORIS
						</h2>
						<p className="text-center text-sm text-[var(--app-text)] mb-4">
							Periode {dateFrom.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}
							{' - '}
							{dateTo.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}
						</p>

						<div className="overflow-x-auto">
							<table className="w-full text-sm border-collapse">
								<thead>
									<tr className="bg-[var(--app-surface-alt)] text-[var(--app-text)]">
										<th className="border border-[var(--app-border)] px-2 py-2 w-[5%]">No.</th>
										<th className="border border-[var(--app-border)] px-2 py-2 w-[30%]">Customer Name</th>
										<th className="border border-[var(--app-border)] px-2 py-2 w-[25%]">Alias Name</th>
										<th className="border border-[var(--app-border)] px-2 py-2 w-[30%]">Address</th>
										<th className="border border-[var(--app-border)] px-2 py-2 w-[10%] print:hidden">Detail</th>
									</tr>
								</thead>
								<tbody>
									{results.length === 0 ? (
										<tr>
											<td colSpan={5} className="border border-[var(--app-border)] px-2 py-4 text-center text-red-600 font-medium">
												Data Not Found
											</td>
										</tr>
									) : (
										results.map((row, idx) => (
											<tr
												key={`${row.blacklist_id}-${row.no}`}
												className={idx % 2 === 0 ? 'bg-[var(--app-surface)]' : 'bg-[var(--app-card)]'}
											>
												<td className="border border-[var(--app-border)] px-2 py-1 text-center">{row.no}.</td>
												<td className="border border-[var(--app-border)] px-2 py-1">{row.name}</td>
												<td className="border border-[var(--app-border)] px-2 py-1">{row.alias}</td>
												<td className="border border-[var(--app-border)] px-2 py-1">{row.address}</td>
												<td className="border border-[var(--app-border)] px-2 py-1 text-center print:hidden">
													<button
														onClick={() => handleViewDetail(row)}
														className="bg-blue-600 hover:bg-blue-700 text-white
														           px-3 py-1 rounded text-xs font-medium transition-colors"
													>
														View
													</button>
												</td>
											</tr>
										))
									)}
								</tbody>
							</table>
						</div>
					</div>
				)}
			</div>
		</div>
	);
};

export default TtotReportPage;