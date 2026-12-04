import { useState, useEffect, useMemo } from "react";
import toast from "react-hot-toast";
import { collection, onSnapshot, doc, updateDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { Lich, PhatSinh, ChamCong, ThuHuong, TaiKhoan } from "../../types";
import {
  TrendingUp, Receipt, CalendarCheck, Clock, XCircle, PieChart, Banknote,
  TrendingDown, CircleDollarSign, DollarSign, AlertTriangle, Search,
  Phone, CheckCircle2, HandCoins, Landmark, Copy
} from "lucide-react";

interface TabThongKeProps {
  homNay: () => string;
  thangThongKe: string;
  setThangThongKe: (val: string) => void;
  lichLamViec: Lich[];
  danhSachPhatSinh: PhatSinh[];
  danhSachTaiKhoan: TaiKhoan[];
  danhSachChamCong: ChamCong[];
  danhSachThuHuong: ThuHuong[];
}

interface KhoanCongNo {
  uniqueKey: string;
  loaiNguon: "lich" | "phatSinh";
  docId: string;
  tenKhach: string;
  soDienThoai: string;
  moTa: string;
  ngayTao: string;
  ngayHan: string;
  tongTien: number;
  daThu: number;
  conNo: number;
  mucDo: "quaHan" | "homNay" | "sapToi";
  soNgayTre: number;
  rawLich?: Lich;
  rawPhatSinh?: PhatSinh;
}

const chuanHoaTheLoai = (loai?: string) => {
  if (!loai) return "Khác";
  const trimmed = loai.trim();
  const lower = trimmed.toLowerCase();
  if (lower === "chụp ảnh cưới" || lower === "ảnh cưới") return "Chụp ảnh cưới";
  if (lower === "phóng sự cưới" || lower === "chụp phóng sự cưới") return "Chụp phóng sự cưới";
  if (lower === "chụp gia đình" || lower === "gia đình") return "Chụp gia đình";
  if (lower === "chụp em bé" || lower === "chụp trẻ em" || lower === "trẻ em") return "Chụp trẻ em";
  if (lower === "chụp thời trang" || lower === "chụp beauty" || lower === "beauty") return "Chụp beauty";
  if (lower === "chụp chân dung" || lower === "chân dung") return "Chụp chân dung";
  if (lower === "chụp sự kiện" || lower === "sự kiện") return "Chụp sự kiện";
  if (lower === "chụp kỷ yếu" || lower === "kỷ yếu") return "Chụp kỷ yếu";
  return trimmed;
};

const DANH_MUC_THE_LOAI_CHUAN = [
  { key: "Chụp ảnh cưới", label: "Ảnh cưới", icon: "💍", activeBg: "bg-rose-50/80 border-rose-200", activeNum: "text-rose-600", activeLabel: "text-rose-700" },
  { key: "Chụp gia đình", label: "Gia đình", icon: "👨‍👩‍👧‍👦", activeBg: "bg-blue-50/80 border-blue-200", activeNum: "text-blue-600", activeLabel: "text-blue-700" },
  { key: "Chụp beauty", label: "Beauty", icon: "💄", activeBg: "bg-pink-50/80 border-pink-200", activeNum: "text-pink-600", activeLabel: "text-pink-700" },
  { key: "Chụp trẻ em", label: "Trẻ em", icon: "👶", activeBg: "bg-amber-50/80 border-amber-200", activeNum: "text-amber-600", activeLabel: "text-amber-700" },
  { key: "Chụp phóng sự cưới", label: "Phóng sự cưới", icon: "💒", activeBg: "bg-purple-50/80 border-purple-200", activeNum: "text-purple-600", activeLabel: "text-purple-700" },
  { key: "Chụp chân dung", label: "Chân dung", icon: "👤", activeBg: "bg-indigo-50/80 border-indigo-200", activeNum: "text-indigo-600", activeLabel: "text-indigo-700" },
  { key: "Chụp sự kiện", label: "Sự kiện", icon: "🎉", activeBg: "bg-emerald-50/80 border-emerald-200", activeNum: "text-emerald-600", activeLabel: "text-emerald-700" },
  { key: "Chụp kỷ yếu", label: "Kỷ yếu", icon: "🎓", activeBg: "bg-teal-50/80 border-teal-200", activeNum: "text-teal-600", activeLabel: "text-teal-700" },
];

function formatTienInput(value: string) {
  const so = value.replace(/\D/g, "");
  return so.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function chuyenTienVeSo(value: string) {
  return Number((value || "").toString().replace(/\./g, "")) || 0;
}

function tinhSoNgayTre(ngayHan: string, homNayStr: string) {
  if (!ngayHan || ngayHan >= homNayStr) return 0;
  const d1 = new Date(`${ngayHan}T00:00:00`).getTime();
  const d2 = new Date(`${homNayStr}T00:00:00`).getTime();
  return Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)));
}

export default function TabThongKe({
  homNay,
  thangThongKe,
  setThangThongKe,
  lichLamViec,
  danhSachPhatSinh,
  danhSachTaiKhoan,
  danhSachChamCong,
  danhSachThuHuong
}: TabThongKeProps) {

  const homNayStr = homNay();
  const [danhSachChiPhi, setDanhSachChiPhi] = useState<any[]>([]);

  // Bộ lọc Báo cáo Công nợ toàn hệ thống
  const [locMucDoNo, setLocMucDoNo] = useState<"tatCa" | "quaHan" | "homNay" | "sapToi">("tatCa");
  const [locNguonNo, setLocNguonNo] = useState<"tatCa" | "lich" | "phatSinh">("tatCa");
  const [tuKhoaNo, setTuKhoaNo] = useState("");

  // Modal thu nợ trực tiếp từ Báo cáo Công nợ
  const [khoanThuNo, setKhoanThuNo] = useState<KhoanCongNo | null>(null);
  const [soTienThu, setSoTienThu] = useState("");
  const [ngayThu, setNgayThu] = useState(homNayStr);
  const [phuongThucThu, setPhuongThucThu] = useState<"Tiền mặt" | "Chuyển khoản">("Chuyển khoản");
  const [dangLuuThuNo, setDangLuuThuNo] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "chiPhi"), (snap) => {
      setDanhSachChiPhi(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  // =======================================================
  // 0. QUÉT TOÀN BỘ CÔNG NỢ TOÀN STUDIO (KHÔNG BỎ SÓT 1 ĐỒNG)
  // =======================================================
  const danhSachCongNoToanHeThong = useMemo<KhoanCongNo[]>(() => {
    const ds: KhoanCongNo[] = [];

    // 1) Quét toàn bộ Lịch chụp (bỏ qua lịch đã hủy)
    lichLamViec.forEach((l) => {
      if (!l.id || l.trangThai === "Hủy lịch") return;

      const tongTien = Number(l.giaTien || 0) + Number((l as any).tienDichVuThem || 0);
      if (tongTien <= 0) return;

      let daThu = 0;
      if (Array.isArray(l.danhSachThanhToan) && l.danhSachThanhToan.length > 0) {
        daThu = l.danhSachThanhToan.reduce((s, t) => s + (Number(t.soTien) || 0), 0);
      } else {
        daThu = Number(l.tienCoc || 0) + Number((l as any).tienThanhToanThem || 0);
      }

      const conNo = tongTien - daThu;
      if (conNo <= 0) return;

      const ngayHan = (l as any).ngayCuoi || l.ngay || homNayStr;
      let mucDo: "quaHan" | "homNay" | "sapToi" = "sapToi";
      if (ngayHan < homNayStr) mucDo = "quaHan";
      else if (ngayHan === homNayStr) mucDo = "homNay";

      ds.push({
        uniqueKey: `lich_${l.id}`,
        loaiNguon: "lich",
        docId: l.id,
        tenKhach: l.tenKhach || "Khách hàng",
        soDienThoai: l.soDienThoai || "",
        moTa: `${l.theLoai || "Lịch chụp"}${(l as any).goiChup ? ` • ${(l as any).goiChup}` : ""}`,
        ngayTao: l.ngay || "",
        ngayHan,
        tongTien,
        daThu,
        conNo,
        mucDo,
        soNgayTre: tinhSoNgayTre(ngayHan, homNayStr),
        rawLich: l
      });
    });

    // 2) Quét toàn bộ Phát sinh / Thuê đồ (có danhSachThanhToan mảng -> tính theo thực thu từng đợt)
    danhSachPhatSinh.forEach((ps) => {
      if (!ps.id) return;
      const tongTien = Number(ps.soTien || 0);
      if (tongTien <= 0) return;

      const dsTT = (ps as any).danhSachThanhToan;
      if (!Array.isArray(dsTT)) return; // Dữ liệu cũ trước khi có cọc mặc định đã thu đủ 100%

      const daThu = dsTT.reduce((s: number, t: any) => s + (Number(t.soTien) || 0), 0);
      const conNo = tongTien - daThu;
      if (conNo <= 0) return;

      const ngayHan = (ps as any).ngayLay || ps.ngayTra || ps.ngay || homNayStr;
      let mucDo: "quaHan" | "homNay" | "sapToi" = "sapToi";
      if (ngayHan < homNayStr) mucDo = "quaHan";
      else if (ngayHan === homNayStr) mucDo = "homNay";

      ds.push({
        uniqueKey: `ps_${ps.id}`,
        loaiNguon: "phatSinh",
        docId: ps.id,
        tenKhach: ps.tenKhach || "Khách phát sinh",
        soDienThoai: ps.soDienThoai || "",
        moTa: `${ps.loai || "Dịch vụ thêm"}${ps.ghiChu ? ` • ${ps.ghiChu}` : ""}`,
        ngayTao: ps.ngay || "",
        ngayHan,
        tongTien,
        daThu,
        conNo,
        mucDo,
        soNgayTre: tinhSoNgayTre(ngayHan, homNayStr),
        rawPhatSinh: ps
      });
    });

    // Sắp xếp: Quá hạn (trễ lâu nhất lên đầu) -> Đến hạn hôm nay -> Sắp tới (gần nhất lên đầu)
    const thuTuMucDo = { quaHan: 0, homNay: 1, sapToi: 2 };
    ds.sort((a, b) => {
      if (thuTuMucDo[a.mucDo] !== thuTuMucDo[b.mucDo]) {
        return thuTuMucDo[a.mucDo] - thuTuMucDo[b.mucDo];
      }
      return a.ngayHan.localeCompare(b.ngayHan);
    });

    return ds;
  }, [lichLamViec, danhSachPhatSinh, homNayStr]);

  const noQuaHan = danhSachCongNoToanHeThong.filter(x => x.mucDo === "quaHan");
  const noHomNay = danhSachCongNoToanHeThong.filter(x => x.mucDo === "homNay");
  const noSapToi = danhSachCongNoToanHeThong.filter(x => x.mucDo === "sapToi");

  const tongTienNoToanHeThong = danhSachCongNoToanHeThong.reduce((s, x) => s + x.conNo, 0);
  const tongTienQuaHan = noQuaHan.reduce((s, x) => s + x.conNo, 0);
  const tongTienHomNay = noHomNay.reduce((s, x) => s + x.conNo, 0);
  const tongTienSapToi = noSapToi.reduce((s, x) => s + x.conNo, 0);

  const danhSachCongNoHienThi = danhSachCongNoToanHeThong.filter((item) => {
    if (locMucDoNo !== "tatCa" && item.mucDo !== locMucDoNo) return false;
    if (locNguonNo !== "tatCa" && item.loaiNguon !== locNguonNo) return false;
    if (tuKhoaNo.trim()) {
      const kw = tuKhoaNo.toLowerCase().trim();
      const matchTen = item.tenKhach.toLowerCase().includes(kw);
      const matchSdt = item.soDienThoai.replace(/\s/g, "").includes(kw.replace(/\s/g, ""));
      const matchMoTa = item.moTa.toLowerCase().includes(kw);
      if (!matchTen && !matchSdt && !matchMoTa) return false;
    }
    return true;
  });

  const moModalThuNo = (item: KhoanCongNo) => {
    setKhoanThuNo(item);
    setSoTienThu(formatTienInput(String(item.conNo)));
    setNgayThu(homNay());
    setPhuongThucThu("Chuyển khoản");
  };

  const xacNhanThuNo = async () => {
    if (!khoanThuNo || dangLuuThuNo) return;
    const soTienNum = chuyenTienVeSo(soTienThu);
    if (soTienNum <= 0) { toast.error("Vui lòng nhập số tiền thu!"); return; }
    if (soTienNum > khoanThuNo.conNo) { toast.error("Số tiền nhập vượt quá số còn nợ!"); return; }

    setDangLuuThuNo(true);
    try {
      const dotMoi = {
        idStr: Date.now().toString(),
        soTien: soTienNum,
        phuongThuc: phuongThucThu,
        ngay: ngayThu || homNayStr,
        daNopTien: false
      };

      if (khoanThuNo.loaiNguon === "lich" && khoanThuNo.rawLich) {
        const l = khoanThuNo.rawLich;
        let existingList: any[] = [];
        if (Array.isArray(l.danhSachThanhToan) && l.danhSachThanhToan.length > 0) {
          existingList = [...l.danhSachThanhToan];
        } else {
          if (Number(l.tienCoc || 0) > 0) {
            existingList.push({
              idStr: "c1",
              soTien: Number(l.tienCoc || 0),
              phuongThuc: l.phuongThucCoc || "Chuyển khoản",
              ngay: l.ngayGhiNhanCoc || l.ngay || homNayStr,
              daNopTien: Boolean((l as any).daNopTienCoc)
            });
          }
          if (Number((l as any).tienThanhToanThem || 0) > 0) {
            existingList.push({
              idStr: "c2",
              soTien: Number((l as any).tienThanhToanThem || 0),
              phuongThuc: (l as any).phuongThucThanhToanThem || "Chuyển khoản",
              ngay: (l as any).ngayThanhToanThem || l.ngay || homNayStr,
              daNopTien: Boolean((l as any).daNopTienThanhToanThem)
            });
          }
        }
        existingList.push(dotMoi);

        await updateDoc(doc(db, "lichStudio", khoanThuNo.docId), {
          tienCoc: 0,
          tienThanhToanThem: 0,
          danhSachThanhToan: existingList
        });
      } else if (khoanThuNo.loaiNguon === "phatSinh" && khoanThuNo.rawPhatSinh) {
        const ps = khoanThuNo.rawPhatSinh;
        const existingList = Array.isArray((ps as any).danhSachThanhToan)
          ? [...(ps as any).danhSachThanhToan]
          : [];
        existingList.push(dotMoi);
        const allCashSigned = existingList.every((t: any) => t.phuongThuc !== "Tiền mặt" || t.daNopTien);

        await updateDoc(doc(db, "phatSinh", khoanThuNo.docId), {
          danhSachThanhToan: existingList,
          daNopTien: allCashSigned
        });
      }

      toast.success(`✅ Đã thu ${formatTienInput(String(soTienNum))}đ của ${khoanThuNo.tenKhach}!`);
      setKhoanThuNo(null);
    } catch (error) {
      console.error(error);
      toast.error("Lỗi hệ thống khi lưu thu nợ!");
    } finally {
      setDangLuuThuNo(false);
    }
  };

  // =======================================================
  // 1. TÍNH TOÁN DOANH THU, CÔNG NỢ & TIẾN ĐỘ THEO THÁNG CHỌN
  // =======================================================
  const lichTrongThang = lichLamViec.filter(l => (l.ngay || "").startsWith(thangThongKe));
  const phatSinhTrongThang = danhSachPhatSinh.filter(p => (p.ngay || "").startsWith(thangThongKe));

  let doanhThuLichDuKien = 0;
  let tongCongNoThang = 0;
  let soHoanThanh = 0; let soHuy = 0; let soChuaChup = 0;

  // Thống kê số lượng lịch chụp theo từng thể loại (không tính lịch đã hủy)
  const demTheoTheLoai: Record<string, number> = {};
  const standardKeys = new Set(DANH_MUC_THE_LOAI_CHUAN.map(item => item.key));
  const thongKeTheLoaiKhac: Record<string, number> = {};

  lichTrongThang.forEach(l => {
    if (l.trangThai === "Hủy lịch") {
      soHuy++;
      return;
    }

    const tongGia = Number(l.giaTien || 0) + Number((l as any).tienDichVuThem || 0);
    doanhThuLichDuKien += tongGia;

    let tienDaThuCuaLich = 0;
    if (l.danhSachThanhToan && l.danhSachThanhToan.length > 0) {
      tienDaThuCuaLich = l.danhSachThanhToan.reduce((a, b) => a + (Number(b.soTien) || 0), 0);
    } else {
      tienDaThuCuaLich = Number(l.tienCoc || 0) + Number((l as any).tienThanhToanThem || 0);
    }

    const no = tongGia - tienDaThuCuaLich;
    if (no > 0) tongCongNoThang += no;

    if (l.trangThai === "Hoàn thành" || l.trangThai === "Đã chụp xong") soHoanThanh++;
    else soChuaChup++;

    const loai = chuanHoaTheLoai(l.theLoai);
    if (standardKeys.has(loai)) {
      demTheoTheLoai[loai] = (demTheoTheLoai[loai] || 0) + 1;
    } else {
      thongKeTheLoaiKhac[loai] = (thongKeTheLoaiKhac[loai] || 0) + 1;
    }
  });

  const dsTheLoaiKhac = Object.entries(thongKeTheLoaiKhac).sort((a, b) => b[1] - a[1]);
  const tongJobHopLe = lichTrongThang.length - soHuy;

  let doanhThuPhatSinhDuKien = 0;
  phatSinhTrongThang.forEach(p => {
    const tongGiaPS = Number(p.soTien || 0);
    doanhThuPhatSinhDuKien += tongGiaPS;

    const dsTT = (p as any).danhSachThanhToan;
    if (Array.isArray(dsTT)) {
      const daThuPS = dsTT.reduce((s: number, t: any) => s + (Number(t.soTien) || 0), 0);
      const noPS = tongGiaPS - daThuPS;
      if (noPS > 0) tongCongNoThang += noPS;
    }
  });

  const tongDuKien = doanhThuLichDuKien + doanhThuPhatSinhDuKien;

  // === DÒNG TIỀN THỰC THU TRONG THÁNG (ĐÚNG NGÀY TIỀN VỀ) ===
  let thucThuLich = 0;
  lichLamViec.forEach(l => {
    if (l.danhSachThanhToan && l.danhSachThanhToan.length > 0) {
      l.danhSachThanhToan.forEach(tt => {
        if (tt.ngay && tt.ngay.startsWith(thangThongKe)) {
          thucThuLich += Number(tt.soTien || 0);
        }
      });
    } else {
      const ngayCoc = (l as any).ngayGhiNhanCoc || l.ngay || "";
      if (ngayCoc.startsWith(thangThongKe)) {
        thucThuLich += Number(l.tienCoc || 0);
      }
      const ngayThem = (l as any).ngayThanhToanThem || l.ngay || "";
      if (ngayThem.startsWith(thangThongKe)) {
        thucThuLich += Number((l as any).tienThanhToanThem || 0);
      }
    }
  });

  let thucThuPhatSinh = 0;
  danhSachPhatSinh.forEach(p => {
    const dsTT = (p as any).danhSachThanhToan;
    if (Array.isArray(dsTT)) {
      dsTT.forEach((tt: any) => {
        const ngayThuItem = tt.ngay || p.ngay || "";
        if (ngayThuItem.startsWith(thangThongKe)) {
          thucThuPhatSinh += Number(tt.soTien || 0);
        }
      });
    } else if ((p.ngay || "").startsWith(thangThongKe)) {
      thucThuPhatSinh += Number(p.soTien || 0);
    }
  });

  const tongThucThu = thucThuLich + thucThuPhatSinh;

  // =======================================================
  // 2. TÍNH TOÁN QUỸ XUẤT LƯƠNG NHÂN VIÊN
  // =======================================================
  let tongQuyLuong = 0;

  if (thangThongKe) {
    const year = parseInt(thangThongKe.split("-")[0]);
    const month = parseInt(thangThongKe.split("-")[1]);
    const daysInMonth = new Date(year, month, 0).getDate();
    const isCurrentMonth = thangThongKe === homNayStr.slice(0, 7);
    const currentDayNum = parseInt(homNayStr.slice(8, 10));
    const limitDay = isCurrentMonth ? currentDayNum : daysInMonth + 1;
    const pastDates: string[] = [];

    for (let i = 1; i < limitDay; i++) {
      const d = i < 10 ? `0${i}` : `${i}`;
      pastDates.push(`${thangThongKe}-${d}`);
    }

    const nhanVienList = danhSachTaiKhoan.filter((tk) => tk.role !== "admin");

    nhanVienList.forEach((tk) => {
      const chamCongThang = danhSachChamCong.filter((cc) => cc.uid === tk.id && (cc.ngay || "").startsWith(thangThongKe));
      const chamCongMap: Record<string, ChamCong> = {};
      chamCongThang.forEach(cc => { chamCongMap[cc.ngay] = cc; });

      let soNgayNghi = 0; let soLanMuon = 0; let tongPhutMuon = 0;

      pastDates.forEach(date => {
        const record = chamCongMap[date];
        if (!record) { soNgayNghi++; }
        else {
          if (record.trangThaiGiaiTrinh === "Đã duyệt") {
            if (record.loaiGiaiTrinh === "Xin nghỉ phép") { soNgayNghi++; }
          } else {
            if (!record.checkIn || !record.checkOut) { soNgayNghi++; }
            else if (record.diMuon) { soLanMuon++; tongPhutMuon += (record.soPhutMuon || 0); }
          }
        }
      });

      const luongCung = tk.luongCung || 0;
      const luongNgay = luongCung / daysInMonth;
      const luongPhut = luongNgay / 8 / 60;

      const phatDiMuon = Math.round(tongPhutMuon * luongPhut) || 0;
      const soNgayPhatThucTe = Math.max(0, soNgayNghi - 2);
      const phatNghi = Math.round(soNgayPhatThucTe * luongNgay) || 0;

      const chuyenCan = soNgayNghi === 0 && soLanMuon <= 3;
      const tienChuyenCan = chuyenCan ? (tk.thuongChuyenCan || 0) : 0;

      const thuHuongThang = danhSachThuHuong.filter((th) => th.uid === tk.id && (th.ngay || "").startsWith(thangThongKe));
      const tongThuHuong = thuHuongThang.reduce((sum, th) => sum + Number(th.soTien || 0), 0);

      const luongTamTinh = Math.round(luongCung - phatDiMuon - phatNghi + tienChuyenCan + tongThuHuong) || 0;
      tongQuyLuong += Math.max(0, luongTamTinh);
    });
  }

  // =======================================================
  // 3. TÍNH TOÁN CHI PHÍ VẬN HÀNH & LỢI NHUẬN THUẦN
  // =======================================================
  const tongChiPhiVanHanh = danhSachChiPhi
    .filter(c => (c.ngay || "").startsWith(thangThongKe))
    .reduce((sum, item) => sum + (Number(item.soTien) || 0), 0);

  const loiNhuanThuan = tongThucThu - tongQuyLuong - tongChiPhiVanHanh;

  const formatTien = (val: number) => val.toLocaleString("vi-VN");

  return (
    <div className="pb-24 px-2 pt-4 font-sans space-y-6">

      {/* =======================================================
          PHẦN 1: BÁO CÁO TÀI CHÍNH THEO THÁNG
      ======================================================= */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <PieChart size={24} className="text-indigo-600" /> Báo Cáo Tài Chính
          </h2>
        </div>

        <div className="mb-6 bg-slate-50 p-3 rounded-2xl border border-slate-100">
          <label className="text-[10px] font-bold text-slate-500 block mb-1.5 ml-1 uppercase tracking-widest">
            Chọn tháng cần xem
          </label>
          <input
            type="month"
            value={thangThongKe}
            onChange={(e) => setThangThongKe(e.target.value)}
            className="w-full bg-white text-slate-900 p-3.5 rounded-xl border border-slate-200 font-bold text-lg focus:ring-2 focus:ring-indigo-200 outline-none transition-all shadow-sm"
          />
        </div>

        {!thangThongKe ? (
          <div className="text-center py-10 text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <CalendarCheck size={42} className="mx-auto mb-2 opacity-20" />
            <div className="font-bold text-sm">Chọn tháng để xem Doanh thu & Lợi nhuận tháng</div>
          </div>
        ) : (
          <div className="space-y-4 animate-fade-in">

            <div className={`rounded-3xl p-6 text-white shadow-lg relative overflow-hidden ${loiNhuanThuan >= 0 ? "bg-gradient-to-br from-indigo-500 to-purple-700 shadow-indigo-200" : "bg-gradient-to-br from-rose-500 to-red-700 shadow-rose-200"}`}>
              <div className="absolute -top-4 -right-4 opacity-10 text-8xl transform rotate-12 pointer-events-none">✨</div>
              <div className="flex items-center gap-2 text-white/80 text-[10px] font-bold mb-1 uppercase tracking-widest">
                <CircleDollarSign size={14} /> LỢI NHUẬN RÒNG (THÁNG {thangThongKe.split("-")[1]})
              </div>
              <div className="text-4xl font-black tracking-tight mt-1 drop-shadow-sm">
                {loiNhuanThuan < 0 ? "-" : ""}{formatTien(Math.abs(loiNhuanThuan))}<span className="text-2xl font-bold ml-1 opacity-80">đ</span>
              </div>
              <div className="mt-3 text-[11px] font-bold text-white bg-black/20 w-fit px-3 py-1.5 rounded-lg backdrop-blur-sm border border-white/10 flex items-center gap-1.5">
                = (Thực thu) - (Quỹ lương + Vận hành)
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3 shadow-sm relative overflow-hidden">
                <div className="flex items-center gap-1 text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-1.5">
                  <TrendingUp size={12} /> THỰC THU
                </div>
                <div className="text-[15px] font-black text-emerald-700 mt-1">
                  {formatTien(tongThucThu)}đ
                </div>
              </div>

              <div className="bg-rose-50 border border-rose-100 rounded-2xl p-3 shadow-sm relative overflow-hidden">
                <div className="flex items-center gap-1 text-[9px] font-black text-rose-600 uppercase tracking-widest mb-1.5">
                  <TrendingDown size={12} /> QUỸ LƯƠNG
                </div>
                <div className="text-[15px] font-black text-rose-700 mt-1">
                  -{formatTien(tongQuyLuong)}đ
                </div>
              </div>

              <div className="bg-violet-50 border border-violet-100 rounded-2xl p-3 shadow-sm relative overflow-hidden">
                <div className="flex items-center gap-1 text-[9px] font-black text-violet-600 uppercase tracking-widest mb-1.5">
                  <DollarSign size={12} /> VẬN HÀNH
                </div>
                <div className="text-[15px] font-black text-violet-700 mt-1">
                  -{formatTien(tongChiPhiVanHanh)}đ
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-1">
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 shadow-sm">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                  <Receipt size={14} /> Tổng Hợp Đồng Tháng
                </div>
                <div className="text-lg font-black text-slate-700">
                  {formatTien(tongDuKien)}đ
                </div>
              </div>

              <div className="bg-orange-50 border border-orange-100 rounded-2xl p-4 shadow-sm">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-orange-600 uppercase tracking-widest mb-1.5">
                  <Banknote size={14} /> Công Nợ Trong Tháng
                </div>
                <div className="text-lg font-black text-orange-700">
                  {formatTien(tongCongNoThang)}đ
                </div>
              </div>
            </div>

            <h3 className="font-bold text-sm text-slate-800 mt-6 mb-2 ml-1 tracking-tight">Chi tiết nguồn Thực Thu</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white border border-indigo-100 rounded-2xl p-4 shadow-sm flex flex-col justify-center">
                <div className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest mb-1">Từ lịch chụp</div>
                <div className="text-lg font-black text-slate-800">
                  {formatTien(thucThuLich)}đ
                </div>
              </div>

              <div className="bg-white border border-amber-100 rounded-2xl p-4 shadow-sm flex flex-col justify-center">
                <div className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-1">Từ dịch vụ thêm</div>
                <div className="text-lg font-black text-slate-800">
                  {formatTien(thucThuPhatSinh)}đ
                </div>
              </div>
            </div>

            <h3 className="font-bold text-sm text-slate-800 mt-6 mb-2 ml-1 tracking-tight">Tiến độ Lịch chụp ({lichTrongThang.length} Job)</h3>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-white border border-slate-100 rounded-xl p-3 flex flex-col items-center justify-center text-center shadow-sm">
                <CalendarCheck size={18} className="text-emerald-500 mb-1" />
                <div className="text-xl font-black text-slate-700">{soHoanThanh}</div>
                <div className="text-[9px] font-bold text-slate-400 uppercase">Hoàn Thành</div>
              </div>
              <div className="bg-white border border-slate-100 rounded-xl p-3 flex flex-col items-center justify-center text-center shadow-sm">
                <Clock size={18} className="text-blue-500 mb-1" />
                <div className="text-xl font-black text-slate-700">{soChuaChup}</div>
                <div className="text-[9px] font-bold text-slate-400 uppercase">Chưa Chụp</div>
              </div>
              <div className="bg-white border border-slate-100 rounded-xl p-3 flex flex-col items-center justify-center text-center shadow-sm">
                <XCircle size={18} className="text-rose-400 mb-1" />
                <div className="text-xl font-black text-slate-700">{soHuy}</div>
                <div className="text-[9px] font-bold text-slate-400 uppercase">Đã Hủy</div>
              </div>
            </div>

            {/* THỐNG KÊ CHI TIẾT LỊCH CHỤP THEO TỪNG THỂ LOẠI */}
            <div className="pt-2">
              <div className="flex items-baseline justify-between mb-2.5 ml-1">
                <h3 className="font-bold text-sm text-slate-800 tracking-tight">Lịch chụp theo thể loại ({tongJobHopLe} lịch)</h3>
                <span className="text-[10px] font-semibold text-slate-400 italic">* Không tính lịch hủy</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DANH_MUC_THE_LOAI_CHUAN.map((dm) => {
                  const soLuong = demTheoTheLoai[dm.key] || 0;
                  const coLich = soLuong > 0;
                  return (
                    <div
                      key={dm.key}
                      className={`rounded-2xl p-3 border flex items-center justify-between shadow-sm transition-all ${
                        coLich ? dm.activeBg : "bg-slate-50/70 border-slate-100 opacity-60"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-lg shrink-0">{dm.icon}</span>
                        <span className={`text-[11px] font-black leading-tight truncate ${coLich ? dm.activeLabel : "text-slate-500"}`}>
                          {dm.label}
                        </span>
                      </div>
                      <span className={`text-lg font-black ml-2 shrink-0 ${coLich ? dm.activeNum : "text-slate-400"}`}>
                        {soLuong}
                      </span>
                    </div>
                  );
                })}
              </div>

              {dsTheLoaiKhac.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {dsTheLoaiKhac.map(([loai, soLuong]) => (
                    <span
                      key={loai}
                      className="text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200 px-3 py-1.5 rounded-xl flex items-center gap-1.5"
                    >
                      <span>✨ {loai}:</span>
                      <strong className="text-slate-900 font-black">{soLuong}</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}
      </div>

      {/* =======================================================
          PHẦN 2: BÁO CÁO CÔNG NỢ TOÀN HỆ THỐNG (QUÉT TOÀN BỘ THỜI GIAN)
      ======================================================= */}
      <div className="bg-white rounded-3xl shadow-sm border border-rose-100 p-5">
        <div className="flex items-start justify-between gap-2 mb-4">
          <div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
              <AlertTriangle size={22} className="text-rose-600" /> Báo Cáo Công Nợ
            </h2>
            <p className="text-[11px] font-bold text-slate-400 mt-0.5">
              Quét toàn bộ Lịch chụp & Phát sinh qua mọi tháng • Không bỏ sót khoản nào
            </p>
          </div>
          <span className="bg-rose-50 text-rose-600 border border-rose-200 px-2.5 py-1 rounded-xl text-xs font-black shrink-0">
            {danhSachCongNoToanHeThong.length} khoản
          </span>
        </div>

        {/* Thẻ tổng công nợ toàn Studio */}
        <div className="bg-gradient-to-r from-rose-600 to-orange-500 rounded-2xl p-4 text-white shadow-md shadow-rose-100 mb-4">
          <div className="text-[10px] font-black uppercase tracking-widest text-rose-100">
            Tổng công nợ phải thu toàn Studio
          </div>
          <div className="text-3xl font-black mt-1">
            {formatTien(tongTienNoToanHeThong)}đ
          </div>
        </div>

        {/* 3 Ô phân tầng mức độ nợ (bấm để lọc) */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <button
            type="button"
            onClick={() => setLocMucDoNo(locMucDoNo === "quaHan" ? "tatCa" : "quaHan")}
            className={`p-3 rounded-2xl border text-left transition-all active:scale-95 ${
              locMucDoNo === "quaHan"
                ? "bg-rose-600 text-white border-rose-600 shadow-md"
                : "bg-rose-50 text-rose-700 border-rose-200"
            }`}
          >
            <div className={`text-[9px] font-black uppercase ${locMucDoNo === "quaHan" ? "text-rose-100" : "text-rose-500"}`}>
              🔴 Quá hạn ({noQuaHan.length})
            </div>
            <div className="text-xs font-black mt-1 truncate">{formatTien(tongTienQuaHan)}đ</div>
          </button>

          <button
            type="button"
            onClick={() => setLocMucDoNo(locMucDoNo === "homNay" ? "tatCa" : "homNay")}
            className={`p-3 rounded-2xl border text-left transition-all active:scale-95 ${
              locMucDoNo === "homNay"
                ? "bg-amber-500 text-white border-amber-500 shadow-md"
                : "bg-amber-50 text-amber-700 border-amber-200"
            }`}
          >
            <div className={`text-[9px] font-black uppercase ${locMucDoNo === "homNay" ? "text-amber-100" : "text-amber-600"}`}>
              🟠 Hôm nay ({noHomNay.length})
            </div>
            <div className="text-xs font-black mt-1 truncate">{formatTien(tongTienHomNay)}đ</div>
          </button>

          <button
            type="button"
            onClick={() => setLocMucDoNo(locMucDoNo === "sapToi" ? "tatCa" : "sapToi")}
            className={`p-3 rounded-2xl border text-left transition-all active:scale-95 ${
              locMucDoNo === "sapToi"
                ? "bg-blue-600 text-white border-blue-600 shadow-md"
                : "bg-blue-50 text-blue-700 border-blue-200"
            }`}
          >
            <div className={`text-[9px] font-black uppercase ${locMucDoNo === "sapToi" ? "text-blue-100" : "text-blue-600"}`}>
              🔵 Đang cọc ({noSapToi.length})
            </div>
            <div className="text-xs font-black mt-1 truncate">{formatTien(tongTienSapToi)}đ</div>
          </button>
        </div>

        {/* Thanh tìm kiếm & lọc nguồn */}
        <div className="flex flex-col sm:flex-row gap-2 mb-4">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Tìm tên khách, SĐT, gói chụp..."
              value={tuKhoaNo}
              onChange={(e) => setTuKhoaNo(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 py-2.5 pl-9 pr-3 rounded-xl text-xs font-bold text-slate-700 outline-none focus:bg-white focus:border-rose-300"
            />
            <Search size={15} className="absolute left-3 top-3 text-slate-400" />
          </div>
          <div className="flex bg-slate-100 p-1 rounded-xl gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setLocNguonNo("tatCa")}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${locNguonNo === "tatCa" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500"}`}
            >
              Tất cả
            </button>
            <button
              type="button"
              onClick={() => setLocNguonNo("lich")}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${locNguonNo === "lich" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500"}`}
            >
              Lịch chụp
            </button>
            <button
              type="button"
              onClick={() => setLocNguonNo("phatSinh")}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${locNguonNo === "phatSinh" ? "bg-white text-emerald-600 shadow-sm" : "text-slate-500"}`}
            >
              Phát sinh
            </button>
          </div>
        </div>

        {/* Danh sách chi tiết từng khoản nợ */}
        <div className="space-y-2.5 max-h-[520px] overflow-y-auto custom-scrollbar pr-0.5">
          {danhSachCongNoHienThi.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <CheckCircle2 size={36} className="mx-auto mb-2 text-emerald-400" />
              <div className="font-black text-slate-600 text-sm">
                {danhSachCongNoToanHeThong.length === 0
                  ? "Tuyệt vời! Không còn công nợ nào."
                  : "Không có khoản nợ nào khớp bộ lọc."}
              </div>
              {locMucDoNo !== "tatCa" && (
                <button
                  type="button"
                  onClick={() => { setLocMucDoNo("tatCa"); setLocNguonNo("tatCa"); setTuKhoaNo(""); }}
                  className="mt-2 text-xs font-bold text-indigo-600 underline"
                >
                  Xem toàn bộ công nợ
                </button>
              )}
            </div>
          ) : (
            danhSachCongNoHienThi.map((item) => (
              <div
                key={item.uniqueKey}
                className={`rounded-2xl p-3.5 border transition-all ${
                  item.mucDo === "quaHan"
                    ? "bg-rose-50/70 border-rose-200"
                    : item.mucDo === "homNay"
                    ? "bg-amber-50/70 border-amber-200"
                    : "bg-slate-50/70 border-slate-200"
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap mb-1">
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded uppercase ${
                        item.loaiNguon === "lich"
                          ? "bg-indigo-100 text-indigo-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}>
                        {item.loaiNguon === "lich" ? "Lịch chụp" : "Phát sinh"}
                      </span>

                      {item.mucDo === "quaHan" && (
                        <span className="text-[9px] font-black px-2 py-0.5 rounded bg-rose-600 text-white">
                          Quá hạn {item.soNgayTre} ngày ({item.ngayHan.split("-").reverse().join("/")})
                        </span>
                      )}
                      {item.mucDo === "homNay" && (
                        <span className="text-[9px] font-black px-2 py-0.5 rounded bg-amber-500 text-white">
                          Đến hạn hôm nay
                        </span>
                      )}
                      {item.mucDo === "sapToi" && (
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                          Hạn: {item.ngayHan.split("-").reverse().join("/")}
                        </span>
                      )}
                    </div>

                    <div className="font-black text-slate-900 text-sm leading-tight">
                      {item.tenKhach}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 mt-0.5 truncate">
                      {item.moTa}
                    </div>

                    {item.soDienThoai && (
                      <div className="flex items-center gap-2 mt-1.5">
                        <a href={`tel:${item.soDienThoai}`} className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline">
                          <Phone size={11} /> {item.soDienThoai}
                        </a>
                        <button
                          type="button"
                          onClick={() => { navigator.clipboard.writeText(item.soDienThoai); toast.success("Đã copy SĐT!"); }}
                          className="text-slate-400 hover:text-slate-700 p-0.5"
                          title="Copy SĐT"
                        >
                          <Copy size={11} />
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => moModalThuNo(item)}
                    className="shrink-0 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black px-3 py-2 rounded-xl shadow-sm active:scale-95 transition-all"
                  >
                    💵 Thu nợ
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-3 pt-2.5 border-t border-slate-200/70 text-[11px]">
                  <div>
                    <div className="text-[9px] font-bold text-slate-400 uppercase">Tổng tiền</div>
                    <div className="font-bold text-slate-700">{formatTien(item.tongTien)}đ</div>
                  </div>
                  <div>
                    <div className="text-[9px] font-bold text-slate-400 uppercase">Đã thu</div>
                    <div className="font-bold text-emerald-600">{formatTien(item.daThu)}đ</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[9px] font-bold text-rose-500 uppercase">Còn nợ</div>
                    <div className="font-black text-rose-600 text-sm">{formatTien(item.conNo)}đ</div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* MODAL THU NỢ TRỰC TIẾP (HỖ TRỢ THU ĐỦ HOẶC THU 1 PHẦN) */}
      {khoanThuNo && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[200] flex justify-center items-center p-4 animate-fade-in">
          <div className="bg-white rounded-[2rem] p-6 w-full max-w-sm shadow-2xl">
            <div className="w-14 h-14 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-3">
              <Banknote size={28} />
            </div>
            <h3 className="text-lg font-black text-slate-800 text-center mb-1">Thu công nợ</h3>
            <p className="text-xs font-bold text-slate-500 text-center mb-4">
              {khoanThuNo.tenKhach} • <span className="text-rose-600">Còn nợ {formatTien(khoanThuNo.conNo)}đ</span>
            </p>

            <div className="space-y-3 mb-6">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Ngày thu tiền</label>
                <input
                  type="date"
                  value={ngayThu}
                  onChange={(e) => setNgayThu(e.target.value)}
                  className="bg-slate-50 border border-slate-200 p-3 rounded-xl w-full font-bold text-slate-800 outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Số tiền khách trả đợt này</label>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={soTienThu}
                    onChange={(e) => setSoTienThu(formatTienInput(e.target.value))}
                    className="bg-slate-50 border border-slate-200 p-3 rounded-xl w-full font-black text-emerald-600 text-lg pr-8 outline-none"
                  />
                  <span className="absolute right-3 top-3.5 text-slate-400 font-bold">đ</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPhuongThucThu("Tiền mặt")}
                  className={`flex flex-col items-center justify-center p-3.5 rounded-2xl border-2 transition-all active:scale-95 ${
                    phuongThucThu === "Tiền mặt"
                      ? "border-emerald-500 bg-emerald-50 text-emerald-600 shadow-sm"
                      : "border-slate-100 bg-white text-slate-400"
                  }`}
                >
                  <HandCoins size={24} className="mb-1" />
                  <span className="text-xs font-black">Tiền mặt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhuongThucThu("Chuyển khoản")}
                  className={`flex flex-col items-center justify-center p-3.5 rounded-2xl border-2 transition-all active:scale-95 ${
                    phuongThucThu === "Chuyển khoản"
                      ? "border-blue-500 bg-blue-50 text-blue-600 shadow-sm"
                      : "border-slate-100 bg-white text-slate-400"
                  }`}
                >
                  <Landmark size={24} className="mb-1" />
                  <span className="text-xs font-black">Chuyển khoản</span>
                </button>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setKhoanThuNo(null)}
                className="flex-1 py-3.5 bg-slate-100 text-slate-600 font-black rounded-xl text-sm active:scale-95 transition-all"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={dangLuuThuNo}
                onClick={xacNhanThuNo}
                className="flex-1 py-3.5 bg-rose-600 text-white font-black rounded-xl text-sm shadow-lg shadow-rose-200 hover:bg-rose-700 active:scale-95 transition-all disabled:opacity-50"
              >
                {dangLuuThuNo ? "Đang lưu..." : "XÁC NHẬN THU"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="text-center mt-8 mb-4">
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Suri Wedding App</div>
        <div className="text-[9px] text-slate-400 font-medium">Báo cáo Tài chính & Công nợ toàn hệ thống</div>
      </div>
    </div>
  );
}