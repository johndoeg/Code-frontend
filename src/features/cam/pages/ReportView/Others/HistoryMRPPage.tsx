import { useState, useEffect, useMemo } from 'react';
import api from '@/shared/api/axiosInstance';
import CamViewTabs from '@/features/cam/pages/Onprocess/View/MainView/CamViewTabs';
import type { CamCtx } from '@/features/cam/pages/Onprocess/View/MainView/CamViewTabs';
import { ctxFromEditParams } from '@/shared/utils/helpers';
import { DEFAULT_PAGE_LIMIT } from '@/shared/constants/DefaultValue';
import { alertFillField } from '@/helpers/AlertDialog';

interface Brand { brand: string; brand_nm: string; }
interface Model { model: string; model_nm: string; }
interface VType { type: string; type_nm: string; }
interface CamParams { [key: string]: string; }

interface MRPRow {
	brand_nm: string; model_nm: string; type_nm: string;
	karoseri: string; tahun: string;
	l_amount: number; net_finance: number; execution: string;
	branch_name: string;
	appl_no?: string;
	cust_name?: string;
	cam_params?: CamParams;
}

interface DataResponse {
	rows: MRPRow[];
	show_appl_no: boolean;
}

const ROWS_PER_PAGE = DEFAULT_PAGE_LIMIT;

const fmtNum = (v: number | null | undefined) =>
	v === null || v === undefined || Number.isNaN(Number(v))
		? ""
		: new Intl.NumberFormat("en-US").format(Math.round(Number(v)));

function getPageNumbers(cur: number, total: number): (number | "…")[] {
	const add = (p: number, set: Set<number>) => { if (p >= 1 && p <= total) set.add(p); };
	const s = new Set<number>();
	[1, 2, cur - 1, cur, cur + 1, total - 1, total].forEach(p => add(p, s));
	const pages = Array.from(s).sort((a, b) => a - b);
	const result: (number | "…")[] = [];
	pages.forEach((p, i) => {
		if (i > 0 && p - pages[i - 1] > 1) result.push("…");
		result.push(p);
	});
	return result;
}

const HistoryMRP: React.FC = () => {
	const [brands, setBrands] = useState<Brand[]>([]);
	const [models, setModels] = useState<Model[]>([]);
	const [types, setTypes] = useState<VType[]>([]);

	const [brand, setBrand] = useState<string>("");
	const [model, setModel] = useState<string>("");
	const [type, setType] = useState<string>("");

	const [rows, setRows] = useState<MRPRow[]>([]);
	const [loading, setLoading] = useState<boolean>(false);
	const [typeLoading, setTypeLoading] = useState<boolean>(false);
	const [error, setError] = useState<string | null>(null);
	const [hasSearched, setHasSearched] = useState<boolean>(false);
	const [currentPage, setCurrentPage] = useState<number>(1);
	const [showApplNo, setShowApplNo] = useState<boolean>(false);
	const [activeCam, setActiveCam] = useState<{ ctx: CamCtx } | null>(null);

	useEffect(() => {
		api.get<Brand[]>("/CAM/Others/HistoryMRP/brands")
			.then(res => setBrands(res.data))
			.catch(() => { });
		api.get<Model[]>("/CAM/Others/HistoryMRP/models")
			.then(res => setModels(res.data))
			.catch(() => { });
	}, []);

	useEffect(() => {
		setType("");
		setTypes([]);
		if (!brand || !model) return;

		setTypeLoading(true);
		api.get<VType[]>("/CAM/Others/HistoryMRP/types", { params: { brand, model } })
			.then(res => setTypes(res.data))
			.catch(() => setTypes([]))
			.finally(() => setTypeLoading(false));
	}, [brand, model]);

	const handleSearch = async () => {
		if (!brand) { alertFillField("Please select brand first!"); return; }
		if (!model) { alertFillField("Please select model first!"); return; }
		if (!type) { alertFillField("Please select type first!"); return; }

		setLoading(true);
		setError(null);
		setRows([]);
		setCurrentPage(1);
		setHasSearched(true);

		try {
			const res = await api.get<DataResponse | MRPRow[]>("/CAM/Others/HistoryMRP/data", {
				params: { brand, model, type },
			});
			const payload = res.data;
			const list = Array.isArray(payload) ? payload : payload?.rows;
			setRows(Array.isArray(list) ? list : []);
			setShowApplNo(Array.isArray(payload) ? false : Boolean(payload?.show_appl_no));
		} catch {
			setError("Gagal memuat data. Silakan coba lagi.");
		} finally {
			setLoading(false);
		}
	};

	const totalPages = Math.ceil(rows.length / ROWS_PER_PAGE);
	const paginated = useMemo(
		() => rows.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE),
		[rows, currentPage],
	);
	const pageNumbers = useMemo(() => getPageNumbers(currentPage, totalPages), [currentPage, totalPages]);

	const selectCls = (disabled?: boolean) =>
		`w-full px-3 py-2 border border-[var(--app-border)] rounded-lg text-sm bg-white text-slate-900
		 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
		 ${disabled ? "opacity-60 cursor-not-allowed" : ""}`;

	const TH = "px-3 py-2 text-xs font-semibold text-[var(--app-text)] bg-[var(--app-surface)] border-b border-[var(--app-border)] text-center whitespace-nowrap";
	const TD = (right = false) =>
		`px-3 py-1.5 text-sm border-b border-[var(--app-border)] ${right ? "text-right tabular-nums" : "text-center"} text-[var(--app-text)]`;

	return (
		<div className="min-h-screen bg-[var(--app-surface)] p-4 md:p-6">
			<div className="max-w-full mx-auto">

				<div className="mb-6">
					<h1 className="text-2xl font-semibold text-[var(--app-text)]">History MRP</h1>
					<p className="text-sm text-[var(--app-text)] mt-1">Data disbursement 3 bulan terakhir</p>
				</div>

				<div className="bg-[var(--app-card)] text-[var(--app-text)] rounded-xl border border-[var(--app-border)] p-4 mb-6">
					<div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
						<div>
							<label className="block text-xs font-medium text-[var(--app-text)] mb-1">
								Brand <span className="text-red-500">*</span>
							</label>
							<select
								value={brand}
								onChange={e => { setBrand(e.target.value); setRows([]); setHasSearched(false); }}
								className={selectCls()}
							>
								<option value="" className="bg-white text-slate-900">Select</option>
								{brands.map(b => (
									<option key={b.brand} value={b.brand} className="bg-white text-slate-900">{b.brand_nm}</option>
								))}
							</select>
						</div>

						<div>
							<label className="block text-xs font-medium text-[var(--app-text)] mb-1">
								Model <span className="text-red-500">*</span>
							</label>
							<select
								value={model}
								onChange={e => { setModel(e.target.value); setRows([]); setHasSearched(false); }}
								className={selectCls()}
							>
								<option value="" className="bg-white text-slate-900">Select</option>
								{models.map(m => (
									<option key={m.model} value={m.model} className="bg-white text-slate-900">{m.model_nm}</option>
								))}
							</select>
						</div>

						<div>
							<label className="block text-xs font-medium text-[var(--app-text)] mb-1">
								Type <span className="text-red-500">*</span>
							</label>
							<select
								value={type}
								onChange={e => { setType(e.target.value); setRows([]); setHasSearched(false); }}
								disabled={!brand || !model || typeLoading}
								className={selectCls(!brand || !model || typeLoading)}
							>
								<option value="" className="bg-white text-slate-900">
									{typeLoading ? "Loading…" : (!brand || !model) ? "Select brand & model first" : "Select"}
								</option>
								{types.map(t => (
									<option key={t.type} value={t.type} className="bg-white text-slate-900">{t.type_nm}</option>
								))}
							</select>
						</div>
					</div>

					<button
						onClick={handleSearch}
						disabled={loading}
						className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white
							border border-blue-700 hover:bg-blue-700
							disabled:bg-gray-500 disabled:border-gray-500 disabled:cursor-not-allowed transition-all"
					>
						{loading ? "Mencari…" : "Search"}
					</button>
				</div>

				{error && (
					<div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
						{error}
					</div>
				)}

				{loading && <div className="py-12 text-center text-sm text-[var(--app-text)]">Memuat data…</div>}

				{!loading && hasSearched && rows.length === 0 && !error && (
					<div className="py-16 text-center text-sm text-[var(--app-text)] border border-dashed border-[var(--app-border)] rounded-xl">
						Tidak ada data untuk kombinasi yang dipilih
					</div>
				)}

				{!loading && rows.length > 0 && (
					<>
						<div className="flex items-center gap-3 mb-3">
							<span className="text-sm text-[var(--app-text)]">
								<span className="font-medium text-[var(--app-text)]">{rows.length}</span> records
								&nbsp;·&nbsp; 3 bulan terakhir
							</span>
						</div>

						<div className="bg-[var(--app-card)] text-[var(--app-text)] rounded-xl border border-[var(--app-border)] overflow-hidden">
							<div className="overflow-x-auto">
								<table className="w-full border-collapse">
									<thead>
										<tr>
											<th className={TH} style={{ width: 50 }}>No.</th>
											<th className={TH}>Brand</th>
											<th className={TH}>Model</th>
											<th className={TH}>Type</th>
											<th className={TH}>Karoseri</th>
											<th className={TH}>Year</th>
											<th className={TH}>Asset Value *</th>
											<th className={TH}>Net Finance</th>
											<th className={TH}>Disbursement Date</th>
											<th className={TH}>Branch</th>
											{showApplNo && <th className={TH}>CAM No.</th>}
										</tr>
									</thead>
									<tbody>
										{paginated.map((row, idx) => {
											const globalIdx = (currentPage - 1) * ROWS_PER_PAGE + idx;
											return (
												<tr key={idx} className={globalIdx % 2 === 0 ? "bg-[var(--app-card)]" : "bg-[var(--app-surface)]"}>
													<td className={TD()}>{globalIdx + 1}.</td>
													<td className={TD()}>{row.brand_nm}</td>
													<td className="px-3 py-1.5 text-sm border-b border-[var(--app-border)] text-[var(--app-text)]">{row.model_nm}</td>
													<td className="px-3 py-1.5 text-sm border-b border-[var(--app-border)] text-[var(--app-text)]">{row.type_nm}</td>
													<td className="px-3 py-1.5 text-sm border-b border-[var(--app-border)] text-[var(--app-text)]">{row.karoseri}</td>
													<td className={TD()}>{row.tahun}</td>
													<td className={TD(true)}>{fmtNum(row.l_amount)}</td>
													<td className={TD(true)}>{fmtNum(row.net_finance)}</td>
													<td className={TD()}>{row.execution}</td>
													<td className={TD()}>{row.branch_name}</td>
													{showApplNo && (
														<td className={TD()}>
															{row.cam_params ? (
																<button
																	type="button"
																	onClick={() => setActiveCam({ ctx: ctxFromEditParams(row.cam_params!, row.cust_name ?? "") })}
																	className="text-blue-600 hover:underline"
																>
																	{row.appl_no}
																</button>
															) : (
																row.appl_no
															)}
														</td>
													)}
												</tr>
											);
										})}
									</tbody>
								</table>
							</div>

							{totalPages > 1 && (
								<div className="flex items-center justify-center gap-1 py-3 border-t border-[var(--app-border)] flex-wrap">
									<button onClick={() => setCurrentPage(1)} disabled={currentPage === 1}
										className="px-2 py-1 text-xs rounded border border-[var(--app-border)] disabled:opacity-60 disabled:cursor-not-allowed hover:bg-[var(--app-surface)]"
										title="First page">«</button>
									<button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
										className="px-2 py-1 text-xs rounded border border-[var(--app-border)] disabled:opacity-60 disabled:cursor-not-allowed hover:bg-[var(--app-surface)]"
										title="Previous page">‹</button>

									{pageNumbers.map((p, i) =>
										p === "…" ? (
											<span key={`el-${i}`} className="px-1 text-xs text-[var(--app-text)]">…</span>
										) : (
											<button key={p} onClick={() => setCurrentPage(p as number)}
												className={`px-3 py-1 text-xs rounded border transition-colors ${currentPage === p ? "bg-blue-600 text-white border-blue-600 font-bold" : "border-[var(--app-border)] hover:bg-[var(--app-surface)]"}`}>
												{p}
											</button>
										),
									)}

									<button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
										className="px-2 py-1 text-xs rounded border border-[var(--app-border)] disabled:opacity-60 disabled:cursor-not-allowed hover:bg-[var(--app-surface)]"
										title="Next page">›</button>
									<button onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}
										className="px-2 py-1 text-xs rounded border border-[var(--app-border)] disabled:opacity-60 disabled:cursor-not-allowed hover:bg-[var(--app-surface)]"
										title="Last page">»</button>
								</div>
							)}
						</div>
					</>
				)}
			</div>

			{activeCam && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
					<div
						role="dialog"
						aria-modal="true"
						aria-label={`CAM ${activeCam.ctx.applno} detail`}
						className="flex max-h-[90vh] w-[95vw] flex-col overflow-hidden rounded-2xl bg-[var(--app-card)] shadow-2xl"
					>
						<div className="min-h-0 flex-1 overflow-y-auto">
							<CamViewTabs
								ctx={activeCam.ctx}
								initialMenu={1}
								initialSubmenu={1}
								onHome={() => setActiveCam(null)}
							/>
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

export default HistoryMRP;