import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { collection, addDoc, doc, deleteDoc, updateDoc, increment } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { PhatSinh, TaiKhoan, Lich, KhachHang, ThuHuong } from "../../types";
import ModalHoaHongPhatSinh from "./ModalHoaHongPhatSinh";
import { CheckCircle2, UserCheck, Wallet, Search, ChevronDown, ChevronUp, HandCoins, Landmark, Plus, Trash2, Banknote } from "lucide-react";

function chuyenTienVeSo(value: string) {
  if (!value) return 0;
  return Number(value.toString().replace(/\./g, "")) || 0;
}

interface ThanhToanPS {
  idStr: string;
  soTien: string;
  phuongThuc: "Tiền mặt" | "Chuyển khoản";
  ngay: string;
  daNopTien: boolean;
}

interface TabPhatSinhProps {
  formatTienInput: (val: string) => string;
  danhSachPhatSinh: PhatSinh[];
  laAdmin: boolean;
  hoSoCuaToi: TaiKhoan | null;
  themThuHuong: (uid: string, email: string, hoTen: string, ngay: string, moTa: string, soTien: string) => Promise<void>;
  danhDauDaTraDo: (id: string) => Promise<void>;
  lichLamViec: Lich[];
  danhSachKhachHang: KhachHang[];
  danhSachThuHuong: ThuHuong[];
}

export default function TabPhatSinh({
  formatTienInput, danhSachPhatSinh, laAdmin, hoSoCuaToi, themThuHuong, danhDauDaTraDo, lichLamViec, danhSachKhachHang, danhSachThuHuong
}: TabPhatSinhProps) {

  const localToday = new Date(new Date().getTime() - (new Date().getTimezoneOffset() * 60000)).toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(localToday);
  const [currentMonth, setCurrentMonth] = useState(new Date(localToday));

  const [dangSuaId, setDangSuaId] = useState<string | null>(null);

  const [psKhachHangId, setPsKhachHangId] = useState<string | null>(null);
  const [psNgay, setPsNgay] = useState(localToday);
  const [psNgayLay, setPsNgayLay] = useState("");
  const [psDaLayDo, setPsDaLayDo] = useState(false);
  const [psTenKhach, setPsTenKhach] = useState("");
  const [psSoDienThoai, setPsSoDienThoai] = useState("");

  const [psLoaiDaChon, setPsLoaiDaChon] = useState("");
  const [psLoaiKhac, setPsLoaiKhac] = useState("");

  const [psNgayTra, setPsNgayTra] = useState("");
  const [psSoTien, setPsSoTien] = useState("");

  const [cheDoThanhToan, setCheDoThanhToan] = useState<"thuDu" | "datCoc">("thuDu");
  const [psPhuongThuc, setPsPhuongThuc] = useState<"Tiền mặt" | "Chuyển khoản">("Chuyển khoản");
  const [psDanhSachThanhToan, setPsDanhSachThanhToan] = useState<ThanhToanPS[]>([]);

  const [psGhiChu, setPsGhiChu] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [showHoaHongModal, setShowHoaHongModal] = useState(false);
  const [phatSinhDangChon, setPhatSinhDangChon] = useState<PhatSinh | null>(null);
  const [tienHoaHong, setTienHoaHong] = useState("");
  const [tuKhoa, setTuKhoa] = useState("");

  const [showDsNoPS, setShowDsNoPS] = useState(false);
  const [thuNoItem, setThuNoItem] = useState<PhatSinh | null>(null);
  const [phuongThucThuNo, setPhuongThucThuNo] = useState<"Tiền mặt" | "Chuyển khoản">("Chuyển khoản");
  const [ngayThuNo, setNgayThuNo] = useState(localToday);
  const [soTienThuNo, setSoTienThuNo] = useState("");
  const [dangLuuThuNo, setDangLuuThuNo] = useState(false);

  useEffect(() => {
    if (showModal || showHoaHongModal || thuNoItem) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [showModal, showHoaHongModal, thuNoItem]);

  useEffect(() => {
    const cleanPhone = psSoDienThoai.replace(/\s/g, "");
    if (cleanPhone.length >= 9) {
      const khachCu = danhSachKhachHang.find(kh => (kh.soDienThoai || "").replace(/\s/g, "") === cleanPhone);
      if (khachCu) {
        setPsKhachHangId(khachCu.id!);
        setPsTenKhach(khachCu.tenKhach);
      } else { setPsKhachHangId(null); }
    } else if (cleanPhone.length < 9) { setPsKhachHangId(null); }
  }, [psSoDienThoai, danhSachKhachHang]);

  const isThueDo = (loai: string) => (loai || "").toLowerCase().includes("thuê");

  const getDaThuPS = (item: PhatSinh): number => {
    const ds = (item as any).danhSachThanhToan;
    if (Array.isArray(ds)) {
      return ds.reduce((sum: number, t: any) => sum + (Number(t.soTien) || 0), 0);
    }
    return Number(item.soTien || 0);
  };

  const getConNoPS = (item: PhatSinh): number => {
    return Math.max(0, Number(item.soTien || 0) - getDaThuPS(item));
  };

  const phatSinhTheoNgay = danhSachPhatSinh.reduce((acc: Record<string, PhatSinh[]>, item) => {
    if (!acc[item.ngay]) acc[item.ngay] = [];
    acc[item.ngay].push(item); return acc;
  }, {});

  const henLayTheoNgay = danhSachPhatSinh.reduce((acc: Record<string, PhatSinh[]>, item) => {
    const nl = (item as any).ngayLay;
    if (nl) {
      if (!acc[nl]) acc[nl] = [];
      acc[nl].push(item);
    }
    return acc;
  }, {});

  const traDoTheoNgay = danhSachPhatSinh.reduce((acc: Record<string, PhatSinh[]>, item) => {
    if (isThueDo(item.loai) && item.ngayTra && !item.daTraDo) {
      if (!acc[item.ngayTra]) acc[item.ngayTra] = [];
      acc[item.ngayTra].push(item);
    }
    return acc;
  }, {});

  const dsPhatSinhConNo = danhSachPhatSinh
    .filter(item => getConNoPS(item) > 0)
    .sort((a, b) => ((a as any).ngayLay || a.ngay).localeCompare((b as any).ngayLay || b.ngay));

  const year = currentMonth.getFullYear(); const month = currentMonth.getMonth();
  const firstDayOfMonth = new Date(year, month, 1); const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = (firstDayOfMonth.getDay() + 6) % 7;
  const daysArray: (string | null)[] = [];
  for (let i = 0; i < firstDayIndex; i++) daysArray.push(null);
  for (let i = 1; i <= daysInMonth; i++) daysArray.push(`${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`);

  const prevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));
  const goToToday = () => { setCurrentMonth(new Date(localToday)); setSelectedDate(localToday); setTuKhoa(""); };

  const xoaPhatSinh = async (id?: string) => {
    if (!id) return; if (!laAdmin) { toast.error("Chỉ admin mới được xóa"); return; }
    if (!confirm("Xóa khoản này?")) return;

    const oldPS = danhSachPhatSinh.find(p => p.id === id);
    if (oldPS && oldPS.khachHangId) {
      try { await updateDoc(doc(db, "khachHang", oldPS.khachHangId), { tongChiTieu: increment(-(Number(oldPS.soTien || 0))), soLanDen: increment(-1) }); } catch (e) { }
    }

    await deleteDoc(doc(db, "phatSinh", id)); toast.success("Đã xóa");
  };

  const resetForm = () => {
    setDangSuaId(null); setPsKhachHangId(null);
    setPsNgay(selectedDate); setPsNgayLay(""); setPsDaLayDo(false);
    setPsTenKhach(""); setPsSoDienThoai("");
    setPsLoaiDaChon(""); setPsLoaiKhac(""); setPsNgayTra(""); setPsSoTien("");
    setCheDoThanhToan("thuDu");
    setPsPhuongThuc("Chuyển khoản");
    setPsDanhSachThanhToan([]);
    setPsGhiChu("");
  };

  const handleSua = (item: PhatSinh) => {
    setDangSuaId(item.id!);
    setPsKhachHangId(item.khachHangId || null);
    setPsNgay(item.ngay);
    setPsNgayLay((item as any).ngayLay || "");
    setPsDaLayDo(!!(item as any).daLayDo);
    setPsTenKhach(item.tenKhach || "");
    setPsSoDienThoai(item.soDienThoai || "");

    const standardTypes = ["Thuê váy", "Thuê vest", "Thuê áo dài", "Thuê phụ kiện", "Make-up lẻ", "In thêm ảnh", "Chụp lấy ngay", "Bán lẻ", "Phí di chuyển", "Phí chụp thêm", "Phí đền bù"];
    if (standardTypes.includes(item.loai)) {
      setPsLoaiDaChon(item.loai);
      setPsLoaiKhac("");
    } else {
      setPsLoaiDaChon("Khác");
      setPsLoaiKhac(item.loai);
    }

    setPsNgayTra(item.ngayTra || "");
    setPsSoTien(formatTienInput(String(item.soTien || 0)));

    const dsTT = (item as any).danhSachThanhToan;
    if (Array.isArray(dsTT)) {
      const mapped: ThanhToanPS[] = dsTT.map((t: any, idx: number) => ({
        idStr: t.idStr || `${Date.now()}_${idx}`,
        soTien: formatTienInput(String(t.soTien || 0)),
        phuongThuc: t.phuongThuc === "Tiền mặt" ? "Tiền mặt" : "Chuyển khoản",
        ngay: t.ngay || item.ngay,
        daNopTien: !!t.daNopTien
      }));
      setPsDanhSachThanhToan(mapped);

      const laThuDu1Lan = mapped.length === 1 && chuyenTienVeSo(mapped[0].soTien) === Number(item.soTien || 0) && mapped[0].ngay === item.ngay;
      if (laThuDu1Lan) {
        setCheDoThanhToan("thuDu");
        setPsPhuongThuc(mapped[0].phuongThuc);
      } else {
        setCheDoThanhToan("datCoc");
        setPsPhuongThuc(mapped[0]?.phuongThuc || (item.phuongThuc === "Tiền mặt" ? "Tiền mặt" : "Chuyển khoản"));
      }
    } else {
      const legacyMethod: "Tiền mặt" | "Chuyển khoản" = item.phuongThuc === "Tiền mặt" ? "Tiền mặt" : "Chuyển khoản";
      setPsPhuongThuc(legacyMethod);
      setCheDoThanhToan("thuDu");
      setPsDanhSachThanhToan([{
        idStr: "legacy_full",
        soTien: formatTienInput(String(item.soTien || 0)),
        phuongThuc: legacyMethod,
        ngay: item.ngay,
        daNopTien: !!item.daNopTien
      }]);
    }

    setPsGhiChu(item.ghiChu || "");
    setShowModal(true);
  };

  const chuyenSangDatCoc = () => {
    setCheDoThanhToan("datCoc");
    if (psDanhSachThanhToan.length === 0) {
      setPsDanhSachThanhToan([{
        idStr: Date.now().toString(),
        soTien: "",
        phuongThuc: psPhuongThuc,
        ngay: psNgay || localToday,
        daNopTien: false
      }]);
    }
  };

  const capNhatDotThanhToan = (idStr: string, field: "soTien" | "phuongThuc" | "ngay", val: string) => {
    setPsDanhSachThanhToan(prev =>
      prev.map(tt => {
        if (tt.idStr !== idStr) return tt;
        if (field === "phuongThuc") {
          return { ...tt, phuongThuc: val === "Tiền mặt" ? "Tiền mặt" : "Chuyển khoản" };
        }
        return { ...tt, [field]: val };
      })
    );
  };

  const danhDauDaLayDo = async (id: string) => {
    try {
      await updateDoc(doc(db, "phatSinh", id), { daLayDo: true });
      toast.success("✅ Đã xác nhận giao đồ / thực hiện dịch vụ!");
    } catch (error: any) {
      console.error(error);
      toast.error("Lỗi cập nhật trạng thái giao đồ!");
    }
  };

  const moModalThuNo = (item: PhatSinh) => {
    const conNo = getConNoPS(item);
    setThuNoItem(item);
    setSoTienThuNo(formatTienInput(String(conNo)));
    setPhuongThucThuNo("Chuyển khoản");
    setNgayThuNo(localToday);
  };

  const xacNhanThuNoPS = async () => {
    if (!thuNoItem || dangLuuThuNo) return;
    const soTienNum = chuyenTienVeSo(soTienThuNo);
    const conNo = getConNoPS(thuNoItem);
    if (soTienNum <= 0) { toast.error("Vui lòng nhập số tiền thu!"); return; }
    if (soTienNum > conNo) { toast.error("Số tiền thu vượt quá số còn nợ!"); return; }

    setDangLuuThuNo(true);
    try {
      const existingDs = Array.isArray((thuNoItem as any).danhSachThanhToan)
        ? [...(thuNoItem as any).danhSachThanhToan]
        : [];

      existingDs.push({
        idStr: Date.now().toString(),
        soTien: soTienNum,
        phuongThuc: phuongThucThuNo,
        ngay: ngayThuNo || localToday,
        daNopTien: false
      });

      const allCashSigned = existingDs.every((t: any) => t.phuongThuc !== "Tiền mặt" || t.daNopTien);

      await updateDoc(doc(db, "phatSinh", thuNoItem.id!), {
        danhSachThanhToan: existingDs,
        daNopTien: allCashSigned
      });
      toast.success(`✅ Đã thu ${formatTienInput(String(soTienNum))}đ thành công!`);
      setThuNoItem(null);
    } catch (error) {
      console.error(error);
      toast.error("Lỗi hệ thống khi thu tiền!");
    } finally {
      setDangLuuThuNo(false);
    }
  };

  const xacNhanNhanTien = () => {
    if (!tienHoaHong) { toast.error("Vui lòng nhập số tiền!"); return; }
    if (!hoSoCuaToi) { toast.error("Không tìm thấy tài khoản!"); return; }
    if (!phatSinhDangChon) return;
    const moTaJob = `[Tư vấn ${phatSinhDangChon.loai}] KH: ${phatSinhDangChon.tenKhach || "Khách vãng lai"}`;

    const daBaoCao = danhSachThuHuong?.some(th => th.uid === hoSoCuaToi.id && th.moTa === moTaJob);
    if (daBaoCao) { toast.error("Bạn đã nhận hoa hồng cho khoản này rồi!"); return; }

    themThuHuong(hoSoCuaToi.id, hoSoCuaToi.email, hoSoCuaToi.hoTen || "", phatSinhDangChon.ngay, moTaJob, tienHoaHong);
    setShowHoaHongModal(false); setTienHoaHong("");
  };

  const handleThemPhatSinh = async () => {
    const finalLoai = psLoaiDaChon === "Khác" && psLoaiKhac.trim() !== "" ? psLoaiKhac.trim() : psLoaiDaChon;
    const cleanPhone = psSoDienThoai.replace(/\s/g, "");

    if (!psNgay || !finalLoai || !psSoTien || !psTenKhach || !cleanPhone) {
      toast.error("Vui lòng điền đủ Ngày, Khách, SĐT, Dịch vụ & Tổng tiền!"); return;
    }
    if (isThueDo(finalLoai) && !psNgayTra) {
      toast.error("Với dịch vụ Thuê đồ, vui lòng chọn Ngày hẹn trả!"); return;
    }

    let finalKhId = psKhachHangId;
    const tienPhatSinhMoi = chuyenTienVeSo(psSoTien);

    let danhSachThanhToanLuu: { idStr: string; soTien: number; phuongThuc: "Tiền mặt" | "Chuyển khoản"; ngay: string; daNopTien: boolean }[] = [];

    if (cheDoThanhToan === "thuDu") {
      const existingFirst = psDanhSachThanhToan[0];
      const giuTrangThaiKy = !!(
        dangSuaId &&
        existingFirst &&
        existingFirst.phuongThuc === psPhuongThuc &&
        chuyenTienVeSo(existingFirst.soTien) === tienPhatSinhMoi &&
        existingFirst.daNopTien
      );
      danhSachThanhToanLuu = [{
        idStr: existingFirst?.idStr || Date.now().toString(),
        soTien: tienPhatSinhMoi,
        phuongThuc: psPhuongThuc,
        ngay: psNgay,
        daNopTien: giuTrangThaiKy
      }];
    } else {
      danhSachThanhToanLuu = psDanhSachThanhToan
        .filter(t => chuyenTienVeSo(t.soTien) > 0)
        .map(t => ({
          idStr: t.idStr,
          soTien: chuyenTienVeSo(t.soTien),
          phuongThuc: t.phuongThuc,
          ngay: t.ngay || psNgay,
          daNopTien: !!t.daNopTien
        }));

      const tongDaThu = danhSachThanhToanLuu.reduce((s, t) => s + t.soTien, 0);
      if (tongDaThu > tienPhatSinhMoi) {
        toast.error("Tổng tiền cọc / thanh toán đang lớn hơn Tổng giá dịch vụ!");
        return;
      }
    }

    const allCashSigned = danhSachThanhToanLuu.every(t => t.phuongThuc !== "Tiền mặt" || t.daNopTien);
    const phuongThucDaiDien = danhSachThanhToanLuu[0]?.phuongThuc || psPhuongThuc;

    try {
      if (!finalKhId && !dangSuaId) {
        const khRef = await addDoc(collection(db, "khachHang"), {
          tenKhach: psTenKhach, soDienThoai: cleanPhone,
          nguonKhach: "Tự động tạo từ Phát sinh",
          ngayTao: new Date().toISOString(),
          tongChiTieu: tienPhatSinhMoi,
          soLanDen: 1
        });
        finalKhId = khRef.id;
        toast.success(`Đã tự động tạo Hồ sơ CRM cho khách mới!`);
      }

      const psData: any = {
        khachHangId: finalKhId,
        ngay: psNgay,
        ngayLay: psNgayLay || "",
        daLayDo: psNgayLay ? psDaLayDo : true,
        tenKhach: psTenKhach, soDienThoai: cleanPhone,
        loai: finalLoai, ngayTra: isThueDo(finalLoai) ? psNgayTra : "",
        soTien: tienPhatSinhMoi,
        phuongThuc: phuongThucDaiDien,
        daNopTien: allCashSigned,
        danhSachThanhToan: danhSachThanhToanLuu,
        ghiChu: psGhiChu
      };

      if (dangSuaId) {
        const oldItem = danhSachPhatSinh.find(p => p.id === dangSuaId);
        const tienCu = Number(oldItem?.soTien || 0);

        await updateDoc(doc(db, "phatSinh", dangSuaId), psData);

        if (oldItem?.khachHangId && finalKhId && oldItem.khachHangId !== finalKhId) {
          try { await updateDoc(doc(db, "khachHang", oldItem.khachHangId), { tongChiTieu: increment(-tienCu), soLanDen: increment(-1) }); } catch (e) { }
          try { await updateDoc(doc(db, "khachHang", finalKhId), { tongChiTieu: increment(tienPhatSinhMoi), soLanDen: increment(1) }); } catch (e) { }
        } else {
          const chenhLech = tienPhatSinhMoi - tienCu;
          if (finalKhId && chenhLech !== 0) {
            try { await updateDoc(doc(db, "khachHang", finalKhId), { tongChiTieu: increment(chenhLech) }); } catch (e) { }
          }
        }
        toast.success("Đã cập nhật dịch vụ phát sinh");
      } else {
        psData.nguoiGhi = hoSoCuaToi?.email || "";

        await addDoc(collection(db, "phatSinh"), psData);
        if (finalKhId && psKhachHangId) {
          try { await updateDoc(doc(db, "khachHang", finalKhId), { tongChiTieu: increment(tienPhatSinhMoi), soLanDen: increment(1) }); } catch (e) { }
        }
        toast.success("Đã lưu dịch vụ phát sinh");
      }

      resetForm();
      setShowModal(false);
    } catch (error) { toast.error("Lỗi cập nhật CSDL"); }
  };

  let dsGiaoDichNgayNay = tuKhoa.trim()
    ? danhSachPhatSinh.filter(item => (item.tenKhach || "").toLowerCase().includes(tuKhoa.toLowerCase()) || (item.soDienThoai || "").includes(tuKhoa))
    : (phatSinhTheoNgay[selectedDate] || []);
  const dsHenLayNgayNay = henLayTheoNgay[selectedDate] || [];
  const dsTraDoNgayNay = danhSachPhatSinh.filter((ps) => isThueDo(ps.loai) && ps.ngayTra === selectedDate);
  const finalLoaiHienTai = psLoaiDaChon === "Khác" ? psLoaiKhac : psLoaiDaChon;

  const tongGiaModal = chuyenTienVeSo(psSoTien);
  const tongDaThuModal = cheDoThanhToan === "thuDu"
    ? tongGiaModal
    : psDanhSachThanhToan.reduce((s, t) => s + chuyenTienVeSo(t.soTien), 0);
  const conNoModal = Math.max(0, tongGiaModal - tongDaThuModal);

  return (
    <div className="pb-24 px-2 pt-2 animate-fade-in">
      <div className="mb-4 relative">
        <input type="text" placeholder="Tìm bằng Tên hoặc SĐT..." value={tuKhoa} onChange={(e) => setTuKhoa(e.target.value)} className="w-full bg-white border border-slate-200 py-4 pl-12 pr-4 rounded-2xl shadow-sm outline-none font-bold text-slate-700 focus:ring-4 focus:ring-emerald-50 transition-all" />
        <Search size={20} className="absolute left-4 top-4 text-slate-400" />
      </div>

      {/* BÁO ĐỘNG ĐƠN PHÁT SINH / THUÊ ĐỒ CÒN NỢ */}
      {dsPhatSinhConNo.length > 0 && !tuKhoa.trim() && (
        <div className="bg-white border-2 border-rose-200 p-3.5 rounded-2xl shadow-sm mb-4">
          <button onClick={() => setShowDsNoPS(!showDsNoPS)} className="w-full flex justify-between items-center text-left outline-none">
            <span className="font-black text-sm text-rose-600 flex items-center gap-2">
              <Banknote size={18} /> Phát sinh / Thuê đồ còn nợ ({dsPhatSinhConNo.length})
            </span>
            <div className="bg-rose-50 text-rose-600 p-1 rounded-full">
              {showDsNoPS ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </div>
          </button>

          {showDsNoPS && (
            <div className="mt-3 space-y-2 animate-fade-in">
              {dsPhatSinhConNo.map(item => {
                const conNo = getConNoPS(item);
                const nl = (item as any).ngayLay;
                return (
                  <div key={`no-${item.id}`} className="bg-rose-50 border border-rose-100 p-3 rounded-xl flex justify-between items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="font-black text-sm text-slate-900 truncate">{item.tenKhach}</div>
                      <div className="text-[10px] font-bold text-slate-500 mt-0.5 flex flex-wrap gap-1.5">
                        <span className="bg-white px-1.5 py-0.5 rounded border border-slate-200">{item.loai}</span>
                        {nl && <span className="bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded border border-blue-100">Hẹn lấy: {nl.split("-").reverse().join("/")}</span>}
                      </div>
                      <div className="text-xs font-black text-rose-600 mt-1">
                        Còn nợ: {formatTienInput(String(conNo))}đ <span className="text-[10px] font-bold text-slate-400">(Đã cọc {formatTienInput(String(getDaThuPS(item)))}đ)</span>
                      </div>
                    </div>
                    <button onClick={() => moModalThuNo(item)} className="bg-rose-600 text-white text-[10px] font-black px-3 py-2.5 rounded-lg shadow-sm hover:bg-rose-700 active:scale-95 transition-all shrink-0">
                      Thu nốt
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {!tuKhoa.trim() && (
        <div className="bg-white rounded-3xl shadow-sm p-5 mb-6 border border-slate-100">
          <div className="flex justify-between items-center mb-4">
            <button onClick={goToToday} className="text-xs font-bold bg-blue-50 text-blue-600 px-4 py-2 rounded-xl active:scale-95 transition-all">Hôm nay</button>
            <div className="flex items-center gap-2">
              <button onClick={prevMonth} className="w-9 h-9 flex items-center justify-center bg-slate-50 rounded-xl hover:bg-slate-100 text-slate-600 font-bold active:scale-90 transition-all">◀</button>
              <div className="font-black text-slate-800 text-sm uppercase tracking-wide w-24 text-center">Th {month + 1}, {year}</div>
              <button onClick={nextMonth} className="w-9 h-9 flex items-center justify-center bg-slate-50 rounded-xl hover:bg-slate-100 text-slate-600 font-bold active:scale-90 transition-all">▶</button>
            </div>
          </div>

          <div className="flex justify-center gap-4 text-[10px] font-bold text-slate-400 mb-4">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Phát sinh</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500"></span> Hẹn lấy</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500"></span> Hẹn trả</span>
          </div>

          <div className="grid grid-cols-7 gap-y-3 gap-x-1 text-center">
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(d => (<div key={d} className="text-[10px] font-black text-slate-400 mb-2">{d}</div>))}
            {daysArray.map((dateStr, idx) => {
              if (!dateStr) return <div key={idx} className="p-2"></div>;
              const isSelected = dateStr === selectedDate;
              const isToday = dateStr === localToday;
              const hasPS = (phatSinhTheoNgay[dateStr] || []).length > 0;
              const hasLay = (henLayTheoNgay[dateStr] || []).length > 0;
              const hasTra = (traDoTheoNgay[dateStr] || []).length > 0;
              return (
                <div key={dateStr} className="flex flex-col items-center justify-start h-12 relative">
                  <button onClick={() => setSelectedDate(dateStr)} className={`w-10 h-10 rounded-2xl text-sm font-bold transition-all ${isSelected ? "bg-emerald-600 text-white shadow-lg shadow-emerald-200 scale-105" : isToday ? "bg-emerald-50 text-emerald-700 font-black" : "bg-slate-50 text-slate-700 hover:bg-slate-100"}`}>{parseInt(dateStr.split('-')[2])}</button>
                  <div className="mt-1 flex gap-1 h-1.5 absolute bottom-[-4px]">
                    {hasPS && <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? "bg-emerald-300" : "bg-emerald-500"}`}></span>}
                    {hasLay && <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? "bg-blue-200" : "bg-blue-500"}`}></span>}
                    {hasTra && <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? "bg-orange-200" : "bg-orange-500"}`}></span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* KHÁCH HẸN LẤY ĐỒ / SỬ DỤNG DỊCH VỤ NGÀY ĐANG CHỌN */}
      {dsHenLayNgayNay.length > 0 && !tuKhoa.trim() && (
        <div className="mb-6">
          <h3 className="font-black text-slate-800 text-lg mb-3 px-1">📦 Hẹn lấy đồ / Làm DV ngày này ({dsHenLayNgayNay.length})</h3>
          {dsHenLayNgayNay.map((item: PhatSinh) => {
            const daLay = !!(item as any).daLayDo;
            const conNo = getConNoPS(item);
            const daThu = getDaThuPS(item);
            return (
              <div key={`lay-${item.id}`} className={`p-5 rounded-3xl border mb-3 shadow-sm ${daLay ? "bg-slate-50 border-slate-200 opacity-75" : "bg-blue-50 border-blue-200"}`}>
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <div className="font-black text-lg text-slate-900 flex items-center gap-1.5">
                      {item.tenKhach} {item.khachHangId && <span title="Khách hàng CRM"><UserCheck size={14} className="text-emerald-500" /></span>}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="text-xs font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-md">{item.loai}</span>
                      <span className="text-[10px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200">Đặt ngày {item.ngay.split("-").reverse().join("/")}</span>
                    </div>
                    <div className="text-xs font-bold mt-2 text-slate-600">
                      Tổng: {formatTienInput(String(item.soTien || 0))}đ • Đã cọc: <span className="text-emerald-600">{formatTienInput(String(daThu))}đ</span>
                      {conNo > 0 && <span className="text-rose-600 font-black"> • Còn thiếu: {formatTienInput(String(conNo))}đ</span>}
                    </div>
                    {item.ghiChu && <div className="text-xs text-slate-500 italic mt-1">{item.ghiChu}</div>}
                  </div>
                  {daLay
                    ? <span className="bg-emerald-100 text-emerald-700 text-[10px] font-black px-2.5 py-1.5 rounded-lg shrink-0">ĐÃ GIAO</span>
                    : <span className="bg-blue-600 text-white text-[10px] font-black px-2.5 py-1.5 rounded-lg shadow-sm shrink-0">CHỜ LẤY</span>
                  }
                </div>

                {(!daLay || conNo > 0) && (
                  <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-blue-200/70">
                    {!daLay && (
                      <button onClick={() => item.id && danhDauDaLayDo(item.id)} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black active:scale-95 transition-all shadow-sm">
                        ✅ Xác nhận đã giao đồ
                      </button>
                    )}
                    {conNo > 0 && (
                      <button onClick={() => moModalThuNo(item)} className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black active:scale-95 transition-all shadow-sm">
                        💵 Thu nốt {formatTienInput(String(conNo))}đ
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {dsTraDoNgayNay.length > 0 && !tuKhoa.trim() && (
        <div className="mb-8">
          <h3 className="font-black text-slate-800 text-lg mb-3 px-1">🛎️ Trả đồ hôm nay</h3>
          {dsTraDoNgayNay.map((item: PhatSinh) => {
            const conNo = getConNoPS(item);
            return (
              <div key={`tra-${item.id}`} className={`p-5 rounded-3xl border mb-3 shadow-sm ${item.daTraDo ? "bg-slate-50 opacity-60" : "bg-orange-50 border-orange-200"}`}>
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-black text-lg flex items-center gap-1.5">{item.tenKhach} {item.khachHangId && <span title="Khách hàng CRM"><UserCheck size={14} className="text-emerald-500" /></span>}</div>
                    <div className="text-xs font-bold text-orange-700 bg-orange-100 px-2 py-1 rounded-md w-fit mt-1">{item.loai}</div>
                    {conNo > 0 && <div className="text-xs font-black text-rose-600 mt-1.5">⚠️ Khách còn nợ: {formatTienInput(String(conNo))}đ</div>}
                  </div>
                  {item.daTraDo ? <span className="bg-emerald-100 text-emerald-700 text-[10px] font-black px-3 py-1.5 rounded-lg">ĐÃ TRẢ</span> : <span className="bg-rose-500 text-white text-[10px] font-black px-3 py-1.5 rounded-lg shadow-sm">CHƯA TRẢ</span>}
                </div>
                {(!item.daTraDo || conNo > 0) && (
                  <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-orange-200">
                    {!item.daTraDo && (
                      <button onClick={() => item.id && danhDauDaTraDo(item.id)} className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-black active:scale-95 transition-all shadow-sm">✅ Xác nhận đã nhận lại đồ</button>
                    )}
                    {conNo > 0 && (
                      <button onClick={() => moModalThuNo(item)} className="py-3 px-4 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black active:scale-95 transition-all shadow-sm">💵 Thu nốt</button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="mb-4 flex justify-between items-end px-1 mt-6">
        <div><h3 className="font-black text-slate-800 text-lg">{tuKhoa.trim() ? "Kết quả tìm kiếm" : "Dịch vụ phát sinh"}</h3><p className="text-xs font-bold text-slate-500 uppercase tracking-wide mt-1">{tuKhoa.trim() ? `Từ khóa: "${tuKhoa}"` : `Ngày ${selectedDate.split("-").reverse().join("/")}`}</p></div>
        <div className="text-sm font-black text-emerald-600 bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-100">{dsGiaoDichNgayNay.length} Giao dịch</div>
      </div>

      <div className="space-y-4">
        {dsGiaoDichNgayNay.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-3xl p-10 text-center shadow-sm">
            <div className="text-5xl mb-4 opacity-50 grayscale">💵</div>
            <h4 className="text-slate-600 font-bold text-base">Không có giao dịch</h4>
          </div>
        ) : (
          [...dsGiaoDichNgayNay].reverse().map((item: PhatSinh) => {
            const dsTT: any[] | null = Array.isArray((item as any).danhSachThanhToan) ? (item as any).danhSachThanhToan : null;
            const daThu = getDaThuPS(item);
            const conNo = getConNoPS(item);
            const ngayLayItem = (item as any).ngayLay;
            const daLayItem = !!(item as any).daLayDo;

            return (
              <div key={item.id} className="bg-white p-5 rounded-3xl border border-slate-100 mb-3 shadow-sm relative hover:shadow-md transition-all group overflow-hidden">
                <div className={`absolute top-0 left-0 bottom-0 w-1.5 ${conNo > 0 ? "bg-rose-500" : isThueDo(item.loai) ? "bg-orange-500" : "bg-emerald-500"}`}></div>

                <div className="absolute right-3 top-3 flex items-center gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleSua(item)} className="w-8 h-8 flex items-center justify-center bg-slate-50 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-all">✏️</button>
                  {laAdmin && item.id && <button onClick={() => xoaPhatSinh(item.id as string)} className="w-8 h-8 flex items-center justify-center bg-slate-50 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-full transition-all">🗑</button>}
                </div>

                <div className="flex justify-between ml-2 mt-1">
                  <div className="pr-14 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 mb-2">
                      <div className="text-[10px] font-black px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-600 w-fit">{item.loai}</div>

                      {!dsTT && (
                        item.phuongThuc === "Tiền mặt" ? (
                          <div className={`text-[10px] font-black px-2 py-1 rounded-md border flex items-center gap-1 ${item.daNopTien ? 'border-emerald-200 text-emerald-600 bg-emerald-50' : 'border-orange-200 text-orange-600 bg-orange-50'}`}>
                            <HandCoins size={12} /> TM {item.daNopTien ? '(Sếp đã nhận)' : '(Két)'}
                          </div>
                        ) : (
                          <div className="text-[10px] font-black px-2 py-1 rounded-md border border-blue-200 text-blue-600 bg-blue-50/50 flex items-center gap-1"><Landmark size={12} /> CK</div>
                        )
                      )}

                      {conNo > 0 ? (
                        <div className="text-[10px] font-black px-2 py-1 rounded-md bg-rose-50 text-rose-600 border border-rose-200">
                          Còn nợ: {formatTienInput(String(conNo))}đ
                        </div>
                      ) : (
                        <div className="text-[10px] font-black px-2 py-1 rounded-md bg-emerald-50 text-emerald-600 border border-emerald-100">
                          Đã thu đủ
                        </div>
                      )}
                    </div>

                    <div className="font-black text-slate-800 text-lg flex items-center gap-1.5 mt-1 leading-tight">
                      {item.tenKhach} {item.khachHangId && <span title="Khách hàng CRM"><UserCheck size={16} className="text-emerald-500" /></span>}
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {ngayLayItem && (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${daLayItem ? "bg-slate-50 text-slate-500 border-slate-200" : "bg-blue-50 text-blue-600 border-blue-200"}`}>
                          📦 Hẹn lấy: {ngayLayItem.split("-").reverse().join("/")} {daLayItem ? "(Đã giao)" : "(Chờ lấy)"}
                        </span>
                      )}
                      {item.ngayTra && (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${item.daTraDo ? "bg-slate-50 text-slate-500 border-slate-200" : "bg-orange-50 text-orange-600 border-orange-200"}`}>
                          👗 Hẹn trả: {item.ngayTra.split("-").reverse().join("/")} {item.daTraDo ? "(Đã trả)" : ""}
                        </span>
                      )}
                    </div>

                    {item.ghiChu && <div className="text-xs font-medium text-slate-500 mt-1.5 italic">{item.ghiChu}</div>}

                    {dsTT && dsTT.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2.5">
                        {dsTT.map((tt: any, i: number) => (
                          <div key={tt.idStr || i} className={`text-[9px] font-bold px-2 py-0.5 rounded border ${tt.phuongThuc === 'Tiền mặt' ? (tt.daNopTien ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-orange-50 text-orange-600 border-orange-200') : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                            {(tt.ngay || item.ngay).split("-").reverse().join("/")}: +{formatTienInput(String(tt.soTien))} ({tt.phuongThuc === "Tiền mặt" ? (tt.daNopTien ? "TM-Sếp ký" : "TM-Chờ ký") : "CK"})
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap justify-between items-end gap-2 mt-4 pt-4 border-t border-slate-100 ml-2">
                  <div className="flex gap-2">
                    <button onClick={() => { setPhatSinhDangChon(item); setShowHoaHongModal(true); }} className="bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold px-3.5 py-2.5 rounded-xl transition-all shadow-sm active:scale-95">🙋‍♂️ Hoa hồng</button>
                    {conNo > 0 && (
                      <button onClick={() => moModalThuNo(item)} className="bg-rose-600 text-white hover:bg-rose-700 text-xs font-black px-3.5 py-2.5 rounded-xl transition-all shadow-sm active:scale-95">💵 Thu nốt</button>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-black text-emerald-600">+{formatTienInput(String(item.soTien || 0))}đ</div>
                    {conNo > 0 && (
                      <div className="text-[10px] font-bold text-slate-400">Đã cọc/thu: {formatTienInput(String(daThu))}đ</div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <button onClick={() => { resetForm(); setPsNgay(selectedDate); setShowModal(true); }} className="fixed bottom-24 right-6 w-14 h-14 bg-emerald-600 text-white rounded-full text-3xl shadow-xl shadow-emerald-200/50 z-40 hover:scale-110 active:scale-90 transition-all flex items-center justify-center"><Wallet size={24} /></button>

      {/* MODAL THU NỐT PHẦN CÒN LẠI */}
      {thuNoItem && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[130] flex justify-center items-center p-4 animate-fade-in">
          <div className="bg-white rounded-[2rem] p-6 w-full max-w-sm shadow-2xl">
            <div className="w-14 h-14 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-3"><Banknote size={28} /></div>
            <h3 className="text-lg font-black text-slate-800 text-center mb-1">Thu tiền phát sinh</h3>
            <p className="text-xs font-bold text-slate-500 text-center mb-5">
              {thuNoItem.tenKhach} • <span className="text-rose-600">Còn nợ {formatTienInput(String(getConNoPS(thuNoItem)))}đ</span>
            </p>

            <div className="space-y-3 mb-6">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Ngày thu</label>
                <input type="date" value={ngayThuNo} onChange={(e) => setNgayThuNo(e.target.value)} className="bg-slate-50 border border-slate-200 p-3 rounded-xl w-full font-bold text-slate-800 outline-none" />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Số tiền thu đợt này</label>
                <div className="relative">
                  <input type="text" value={soTienThuNo} onChange={(e) => setSoTienThuNo(formatTienInput(e.target.value))} className="bg-slate-50 border border-slate-200 p-3 rounded-xl w-full font-black text-emerald-600 text-lg pr-8 outline-none" />
                  <span className="absolute right-3 top-3.5 text-slate-400 font-bold">đ</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button type="button" onClick={() => setPhuongThucThuNo("Tiền mặt")} className={`flex flex-col items-center justify-center p-3.5 rounded-2xl border-2 transition-all active:scale-95 ${phuongThucThuNo === 'Tiền mặt' ? 'border-emerald-500 bg-emerald-50 text-emerald-600 shadow-sm' : 'border-slate-100 bg-white text-slate-400'}`}>
                  <HandCoins size={24} className="mb-1" />
                  <span className="text-xs font-black">Tiền mặt</span>
                </button>
                <button type="button" onClick={() => setPhuongThucThuNo("Chuyển khoản")} className={`flex flex-col items-center justify-center p-3.5 rounded-2xl border-2 transition-all active:scale-95 ${phuongThucThuNo === 'Chuyển khoản' ? 'border-blue-500 bg-blue-50 text-blue-600 shadow-sm' : 'border-slate-100 bg-white text-slate-400'}`}>
                  <Landmark size={24} className="mb-1" />
                  <span className="text-xs font-black">Chuyển khoản</span>
                </button>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button onClick={() => setThuNoItem(null)} className="flex-1 py-3.5 bg-slate-100 text-slate-600 font-black rounded-xl text-sm active:scale-95 transition-all">Hủy</button>
              <button onClick={xacNhanThuNoPS} disabled={dangLuuThuNo} className="flex-1 py-3.5 bg-rose-600 text-white font-black rounded-xl text-sm shadow-lg shadow-rose-200 hover:bg-rose-700 active:scale-95 transition-all disabled:opacity-50">
                {dangLuuThuNo ? "Đang lưu..." : "XÁC NHẬN THU"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL THÊM / SỬA PHÁT SINH */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-end sm:items-center z-[100] sm:p-4 overscroll-none touch-none">
          <div className="bg-white w-full sm:max-w-md h-[92vh] sm:h-auto sm:max-h-[90vh] rounded-t-[2rem] sm:rounded-[2rem] shadow-2xl flex flex-col overflow-hidden animate-fade-in touch-auto border border-white">

            <div className="flex justify-between items-center p-4 bg-slate-50 border-b border-slate-200 shrink-0 shadow-sm z-10">
              <button onClick={() => setShowModal(false)} className="text-slate-500 font-bold px-4 py-2 hover:bg-slate-200 rounded-xl transition-all active:scale-95">Hủy</button>
              <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                {dangSuaId ? "✏️ Cập nhật phát sinh" : "✨ Dịch vụ phát sinh"}
              </h3>
              <button onClick={handleThemPhatSinh} className="text-emerald-600 bg-emerald-50 hover:bg-emerald-100 font-black px-4 py-2 rounded-xl transition-all active:scale-95">LƯU</button>
            </div>

            <div className="p-5 overflow-y-auto custom-scrollbar flex-1 space-y-4 pb-12 overscroll-contain">

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2 block mb-1.5">SĐT Khách Hàng (*)</label>
                  <div className="relative">
                    <input type="tel" value={psSoDienThoai} onChange={(e) => setPsSoDienThoai(e.target.value)} placeholder="Nhập SĐT để tìm kiếm tự động..." className={`bg-slate-50 border p-3.5 rounded-2xl w-full text-slate-900 font-black outline-none focus:ring-4 transition-all pr-24 ${psKhachHangId ? "border-emerald-200 focus:ring-emerald-50 bg-emerald-50/30" : "border-slate-100 focus:ring-emerald-50"}`} />
                    {psKhachHangId && <span className="absolute right-3 top-3.5 text-[10px] font-black text-emerald-600 bg-emerald-100 px-2 py-1 rounded-lg uppercase tracking-wider flex items-center gap-1"><CheckCircle2 size={12} /> Khách cũ</span>}
                    {!psKhachHangId && psSoDienThoai.replace(/\s/g, "").length >= 9 && <span className="absolute right-3 top-3.5 text-[10px] font-black text-amber-600 bg-amber-100 px-2 py-1 rounded-lg uppercase tracking-wider">✨ Tạo mới</span>}
                  </div>
                </div>

                <div className="col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2 block mb-1.5 flex justify-between">
                    Tên Khách Hàng (*)
                    {psKhachHangId && <span className="text-emerald-500 italic lowercase">(Đã tự điền)</span>}
                  </label>
                  <input type="text" value={psTenKhach} onChange={(e) => setPsTenKhach(e.target.value)} placeholder="Tên khách hàng..." className={`border p-3.5 rounded-2xl w-full font-bold outline-none focus:ring-4 transition-all ${psKhachHangId ? "bg-emerald-50/30 border-emerald-200 text-emerald-800" : "bg-slate-50 border-slate-100 text-slate-900 focus:ring-emerald-50"}`} />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2 block mb-1.5">Ngày tạo / Đặt (*)</label>
                  <input type="date" value={psNgay} onChange={(e) => setPsNgay(e.target.value)} className="bg-slate-50 border border-slate-100 p-3.5 rounded-2xl w-full text-emerald-700 font-black outline-none focus:ring-4 focus:ring-emerald-50 focus:border-emerald-200 transition-all" />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2 block mb-1.5">Loại dịch vụ (*)</label>
                  <div className="relative">
                    <select
                      value={psLoaiDaChon}
                      onChange={(e) => setPsLoaiDaChon(e.target.value)}
                      className="appearance-none bg-slate-50 border border-slate-100 p-3.5 rounded-2xl w-full text-slate-900 font-bold outline-none focus:ring-4 focus:ring-emerald-50 transition-all pr-8"
                    >
                      <option value="">- Chọn dịch vụ -</option>
                      <optgroup label="👗 Nhóm Cho Thuê">
                        <option value="Thuê váy">Thuê váy</option>
                        <option value="Thuê vest">Thuê vest</option>
                        <option value="Thuê áo dài">Thuê áo dài</option>
                        <option value="Thuê phụ kiện">Thuê phụ kiện</option>
                      </optgroup>
                      <optgroup label="💄 Nhóm Dịch vụ lẻ">
                        <option value="Make-up lẻ">Make-up lẻ</option>
                        <option value="In thêm ảnh">In thêm ảnh / Khung</option>
                        <option value="Chụp lấy ngay">Chụp thẻ / Lấy ngay</option>
                        <option value="Bán lẻ">Bán phụ kiện lẻ</option>
                      </optgroup>
                      <optgroup label="⚠️ Nhóm Phụ phí">
                        <option value="Phí di chuyển">Phí di chuyển</option>
                        <option value="Phí chụp thêm">Phí chụp thêm giờ</option>
                        <option value="Phí đền bù">Phí đền bù / Giặt là</option>
                      </optgroup>
                      <option value="Khác">✨ Khác...</option>
                    </select>
                    <ChevronDown size={16} className="absolute right-3 top-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                {psLoaiDaChon === "Khác" && (
                  <div className="col-span-2 animate-fade-in">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2 block mb-1.5">Nhập dịch vụ khác (*)</label>
                    <input type="text" value={psLoaiKhac} onChange={(e) => setPsLoaiKhac(e.target.value)} placeholder="VD: Thuê xe đi ngoại cảnh..." className="bg-slate-50 border border-slate-100 p-3.5 rounded-2xl w-full text-slate-900 font-bold outline-none focus:ring-4 focus:ring-emerald-50 transition-all" />
                  </div>
                )}

                <div className={isThueDo(finalLoaiHienTai) ? "col-span-1" : "col-span-2"}>
                  <label className="text-[10px] font-bold text-blue-600 uppercase tracking-widest ml-2 block mb-1.5">Ngày hẹn lấy / Làm DV</label>
                  <input type="date" value={psNgayLay} onChange={(e) => setPsNgayLay(e.target.value)} className="bg-blue-50 border border-blue-100 p-3.5 rounded-2xl w-full text-blue-700 font-black outline-none focus:ring-4 focus:ring-blue-100 transition-all" />
                </div>

                {isThueDo(finalLoaiHienTai) && (
                  <div className="col-span-1 animate-fade-in">
                    <label className="text-[10px] font-bold text-orange-500 uppercase tracking-widest ml-2 block mb-1.5">Ngày hẹn trả (*)</label>
                    <input type="date" value={psNgayTra} onChange={(e) => setPsNgayTra(e.target.value)} className="bg-orange-50 border border-orange-100 p-3.5 rounded-2xl w-full text-orange-700 font-black outline-none focus:ring-4 focus:ring-orange-100 transition-all" />
                  </div>
                )}

                {/* TỔNG GIÁ & CHẾ ĐỘ ĐẶT CỌC / THU ĐỦ */}
                <div className="col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2 block mb-1.5">Tổng giá dịch vụ (*)</label>
                  <div className="relative">
                    <input type="text" value={psSoTien} onChange={(e) => setPsSoTien(formatTienInput(e.target.value))} placeholder="0" className="bg-slate-50 border border-slate-100 p-3.5 rounded-2xl w-full text-emerald-700 font-black outline-none focus:ring-4 focus:ring-emerald-50 pr-8 transition-all text-lg" />
                    <span className="absolute right-4 top-4 text-slate-400 font-black">đ</span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl mt-3">
                    <button
                      type="button"
                      onClick={() => setCheDoThanhToan("thuDu")}
                      className={`py-2.5 rounded-lg text-[11px] font-black transition-all ${cheDoThanhToan === "thuDu" ? "bg-white text-emerald-600 shadow-sm" : "text-slate-500"}`}
                    >
                      ✅ Thu đủ 100%
                    </button>
                    <button
                      type="button"
                      onClick={chuyenSangDatCoc}
                      className={`py-2.5 rounded-lg text-[11px] font-black transition-all ${cheDoThanhToan === "datCoc" ? "bg-white text-orange-600 shadow-sm" : "text-slate-500"}`}
                    >
                      💰 Đặt cọc trước
                    </button>
                  </div>

                  {cheDoThanhToan === "thuDu" ? (
                    <div className="flex gap-1.5 mt-2.5">
                      <button type="button" onClick={(e) => { e.preventDefault(); setPsPhuongThuc("Tiền mặt"); }} className={`flex-1 py-3 flex items-center justify-center gap-2 rounded-xl text-xs font-black border-2 transition-all ${psPhuongThuc === 'Tiền mặt' ? 'bg-emerald-50 border-emerald-500 text-emerald-600 shadow-sm' : 'bg-white border-slate-100 text-slate-400 hover:bg-slate-50'}`}><HandCoins size={16} /> Tiền mặt</button>
                      <button type="button" onClick={(e) => { e.preventDefault(); setPsPhuongThuc("Chuyển khoản"); }} className={`flex-1 py-3 flex items-center justify-center gap-2 rounded-xl text-xs font-black border-2 transition-all ${psPhuongThuc === 'Chuyển khoản' ? 'bg-blue-50 border-blue-500 text-blue-600 shadow-sm' : 'bg-white border-slate-100 text-slate-400 hover:bg-slate-50'}`}><Landmark size={16} /> Chuyển khoản</button>
                    </div>
                  ) : (
                    <div className="mt-3 bg-orange-50/50 border border-orange-200 rounded-2xl p-3 space-y-2.5 animate-fade-in">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-black text-orange-700 uppercase tracking-wider">Tiền cọc / Các đợt thanh toán</span>
                        <button
                          type="button"
                          onClick={() => setPsDanhSachThanhToan([...psDanhSachThanhToan, { idStr: Date.now().toString(), soTien: "", phuongThuc: "Chuyển khoản", ngay: localToday, daNopTien: false }])}
                          className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200 px-2.5 py-1 rounded-lg text-[10px] font-black flex items-center gap-1"
                        >
                          <Plus size={12} /> Thêm đợt
                        </button>
                      </div>

                      {psDanhSachThanhToan.map((tt) => (
                        <div key={tt.idStr} className="bg-white border border-slate-200 rounded-xl p-2.5 space-y-2 relative shadow-sm">
                          <div className="flex gap-2">
                            <input type="date" value={tt.ngay} onChange={(e) => capNhatDotThanhToan(tt.idStr, "ngay", e.target.value)} className="bg-slate-50 border border-slate-200 p-2 rounded-lg text-xs font-bold text-slate-700 outline-none w-[130px]" />
                            <div className="relative flex-1">
                              <input type="text" value={tt.soTien} onChange={(e) => capNhatDotThanhToan(tt.idStr, "soTien", formatTienInput(e.target.value))} placeholder="Nhập tiền cọc..." className="bg-slate-50 border border-slate-200 p-2 rounded-lg w-full text-emerald-600 font-black text-sm outline-none pr-6" />
                              <span className="absolute right-2 top-2.5 text-slate-400 text-xs font-bold">đ</span>
                            </div>
                          </div>
                          <div className="flex gap-1.5">
                            <button type="button" onClick={() => capNhatDotThanhToan(tt.idStr, "phuongThuc", "Tiền mặt")} className={`flex-1 py-2 flex items-center justify-center gap-1 rounded-lg text-[10px] font-black border ${tt.phuongThuc === "Tiền mặt" ? "bg-emerald-50 border-emerald-500 text-emerald-600" : "bg-white border-slate-200 text-slate-400"}`}><HandCoins size={13} /> TM</button>
                            <button type="button" onClick={() => capNhatDotThanhToan(tt.idStr, "phuongThuc", "Chuyển khoản")} className={`flex-1 py-2 flex items-center justify-center gap-1 rounded-lg text-[10px] font-black border ${tt.phuongThuc === "Chuyển khoản" ? "bg-blue-50 border-blue-500 text-blue-600" : "bg-white border-slate-200 text-slate-400"}`}><Landmark size={13} /> CK</button>
                            <button type="button" onClick={() => setPsDanhSachThanhToan(psDanhSachThanhToan.filter(x => x.idStr !== tt.idStr))} className="w-9 flex items-center justify-center bg-white border border-slate-200 text-rose-500 rounded-lg hover:bg-rose-50"><Trash2 size={14} /></button>
                          </div>
                          {tt.phuongThuc === "Tiền mặt" && tt.daNopTien && (
                            <span className="absolute -top-2 -right-2 bg-emerald-500 text-white text-[8px] font-black px-1.5 py-0.5 rounded shadow-sm">Sếp ký</span>
                          )}
                        </div>
                      ))}

                      <div className="flex justify-between items-center text-xs font-black pt-1 px-1">
                        <span className="text-emerald-700">Đã cọc/thu: {formatTienInput(String(tongDaThuModal))}đ</span>
                        <span className={conNoModal > 0 ? "text-rose-600" : "text-emerald-600"}>
                          {conNoModal > 0 ? `Còn nợ: ${formatTienInput(String(conNoModal))}đ` : "Đã thu đủ"}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-2 block mb-1.5">Ghi chú thêm</label>
                  <textarea value={psGhiChu} onChange={(e) => setPsGhiChu(e.target.value)} placeholder="Mã váy, kích cỡ, yêu cầu chỉnh sửa..." className="bg-slate-50 border border-slate-100 p-3.5 rounded-2xl w-full text-slate-900 font-medium outline-none focus:ring-4 focus:ring-emerald-50 transition-all" rows={2}></textarea>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      <ModalHoaHongPhatSinh showHoaHongModal={showHoaHongModal} setShowHoaHongModal={setShowHoaHongModal} phatSinhDangChon={phatSinhDangChon} tienHoaHong={tienHoaHong} setTienHoaHong={setTienHoaHong} formatTienInput={formatTienInput} xacNhanNhanTien={xacNhanNhanTien} />
    </div>
  );
}