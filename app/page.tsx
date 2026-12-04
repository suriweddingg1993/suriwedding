"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { collection, addDoc, onSnapshot, deleteDoc, doc, updateDoc, getDoc, setDoc } from "firebase/firestore";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, User } from "firebase/auth";
import { db, auth } from "../lib/firebase";
import dynamic from "next/dynamic";
import { useAppData } from "../hooks/useAppData";
import { Role, TabType, TaiKhoan, Lich, PhatSinh, GoiDichVu } from "../types";
import { Home, CalendarDays, Wallet, Clock, FileSpreadsheet, Users, UserCheck, BarChart3, ClipboardList, LogOut, RefreshCw, AlertCircle, Banknote, ChevronDown, ChevronUp, Camera, Layers, DollarSign, Lock, Tag, Landmark, HandCoins, CheckCircle2, PieChart } from "lucide-react";

const TabLuong = dynamic(() => import("./components/TabLuong"), { loading: () => <div className="p-10 text-center text-slate-400 font-bold animate-pulse">Đang tải...</div> });
const TabTinhTrangKH = dynamic(() => import("./components/TabTinhTrangKH"), { loading: () => <div className="p-10 text-center text-slate-400 font-bold animate-pulse">Đang tải...</div> });
const TabThongKe = dynamic(() => import("./components/TabThongKe"), { loading: () => <div className="p-10 text-center text-slate-400 font-bold animate-pulse">Đang tải...</div> });
const TabNhanVien = dynamic(() => import("./components/TabNhanVien"), { loading: () => <div className="p-10 text-center text-slate-400 font-bold animate-pulse">Đang tải...</div> });
const TabPhatSinh = dynamic(() => import("./components/TabPhatSinh"), { loading: () => <div className="p-10 text-center text-slate-400 font-bold animate-pulse">Đang tải...</div> });
const TabLich = dynamic(() => import("./components/TabLich"), { loading: () => <div className="p-10 text-center text-slate-400 font-bold animate-pulse">Đang tải...</div> });
const TabChamCong = dynamic(() => import("./components/TabChamCong"), { loading: () => <div className="p-10 text-center text-slate-400 font-bold animate-pulse">Đang tải...</div> });
const TabKhachHang = dynamic(() => import("./components/TabKhachHang"), { loading: () => <div className="p-10 text-center text-slate-400 font-bold animate-pulse">Đang tải...</div> });
const TabChiPhi = dynamic(() => import("./components/TabChiPhi"), { loading: () => <div className="p-10 text-center text-slate-400 font-bold animate-pulse">Đang tải...</div> });

const ADMIN_CHINH_EMAIL = "dangngocan93@gmail.com";
const APP_VERSION = "v1.4.5";

function homNay() { 
  const d = new Date(); 
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 10); 
}
function ngayMai() { 
  const d = new Date(); 
  d.setDate(d.getDate() + 1);
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 10); 
}

function formatTienInput(value: string) { const so = value.replace(/\D/g, ""); return so.replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
function chuyenTienVeSo(value: string) { return Number(value.replace(/\./g, "")) || 0; }

interface KhoanSoQuy {
  uniqueKey: string;
  source: "lich_array" | "lich_legacy_coc" | "lich_legacy_them" | "phatSinh" | "phatSinh_array";
  docId: string;
  paymentIdStr?: string;
  paymentIndex?: number;
  tenKhach: string;
  moTa: string;
  ngay: string;
  soTien: number;
}

interface KhoanNoHome {
  uniqueKey: string;
  loaiNguon: "lich" | "phatSinh";
  docId: string;
  tenKhach: string;
  moTa: string;
  ngayHan: string;
  tongTien: number;
  daThu: number;
  conNo: number;
  mucDo: "quaHan" | "homNay" | "sapToi";
  rawLich?: Lich;
  rawPhatSinh?: PhatSinh;
}

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [dangTai, setDangTai] = useState(true);
  const [email, setEmail] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [role, setRole] = useState<Role>("staff");
  const [tab, setTab] = useState<TabType | "chiPhi">("home");
  const [coBanCapNhat, setCoBanCapNhat] = useState(false);
  const [hoSoCuaToi, setHoSoCuaToi] = useState<TaiKhoan | null>(null);

  const [showKhachNo, setShowKhachNo] = useState(false);
  const [tabNoHome, setTabNoHome] = useState<"canThuNgay" | "tatCa">("canThuNgay");
  const [tabViecCuaToi, setTabViecCuaToi] = useState<"homNay" | "ngayMai">("homNay");
  
  const [subTabThongKe, setSubTabThongKe] = useState<"baoCao" | "chiPhi">("baoCao");
  const [thangThongKe, setThangThongKe] = useState("");
  
  const [subTabNhanSu, setSubTabNhanSu] = useState<"chamCong" | "danhSach" | "luong">("chamCong");
  const [subTabKhoDo, setSubTabKhoDo] = useState<"traDo" | "goiChup" | "sanPham">("traDo");

  const [isChiPhiUnlocked, setIsChiPhiUnlocked] = useState(false);
  const [maPin, setMaPin] = useState("");

  const [tenGoiMoi, setTenGoiMoi] = useState("");
  const [theLoaiGoiMoi, setTheLoaiGoiMoi] = useState("Chụp ảnh cưới");
  const [chiTietGoiMoi, setChiTietGoiMoi] = useState("");
  const [giaGoiMoi, setGiaGoiMoi] = useState("");
  const [dangSuaGoi, setDangSuaGoi] = useState<string | null>(null);

  const [danhSachSanPham, setDanhSachSanPham] = useState<any[]>([]);
  const [tenSanPhamMoi, setTenSanPhamMoi] = useState("");
  const [giaSanPhamMoi, setGiaSanPhamMoi] = useState("");
  const [dangSuaSanPham, setDangSuaSanPham] = useState<string | null>(null);

  const [lichChuyenTuHome, setLichChuyenTuHome] = useState<Lich | null>(null);

  // MODAL THU NỢ DÙNG CHUNG CHO CẢ LỊCH CHỤP & PHÁT SINH (HỖ TRỢ THU 1 PHẦN HOẶC ĐỦ)
  const [thuNoItem, setThuNoItem] = useState<KhoanNoHome | null>(null);
  const [soTienThuNo, setSoTienThuNo] = useState("");
  const [phuongThucThuNo, setPhuongThucThuNo] = useState<"Tiền mặt" | "Chuyển khoản">("Chuyển khoản");
  const [dangLuuThuNo, setDangLuuThuNo] = useState(false);

  const [modalSoQuy, setModalSoQuy] = useState<null | "choKy" | "daKy" | "chuyenKhoan">(null);
  const [dangKyId, setDangKyId] = useState<string | null>(null);

  const laAdmin = role === "admin";
  const { lichLamViec, danhSachPhatSinh, danhSachChamCong, danhSachThuHuong, danhSachTaiKhoan, danhSachKhachHang, danhSachGoiDichVu } = useAppData(user, laAdmin);

  useEffect(() => {
    const unsubSP = onSnapshot(collection(db, "sanPhamPhu"), (snap) => {
      setDanhSachSanPham(snap.docs.map(d => ({id: d.id, ...d.data()})));
    });
    return () => unsubSP();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "system", "appVersion"), (snap) => {
      if (snap.exists()) {
        if (snap.data().version && snap.data().version !== APP_VERSION) setCoBanCapNhat(true); else setCoBanCapNhat(false);
      } else if (laAdmin) setDoc(doc(db, "system", "appVersion"), { version: APP_VERSION }).catch(e => console.log(e));
    });
    return () => unsub();
  }, [laAdmin]);

  const xacNhanPhatHanh = async () => { try { await setDoc(doc(db, "system", "appVersion"), { version: APP_VERSION }); toast.success("Phát hành thành công!"); } catch (error) { toast.error("Lỗi mạng"); } };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      try {
        setUser(currentUser);
        if (currentUser) {
          const userRef = doc(db, "users", currentUser.uid);
          if (currentUser.email === ADMIN_CHINH_EMAIL) {
            try { await setDoc(userRef, { email: currentUser.email, role: "admin" }, { merge: true }); } catch (e) { }
            const adminSnap = await getDoc(userRef); const adminData = adminSnap.exists() ? adminSnap.data() : {};
            setHoSoCuaToi({ id: currentUser.uid, email: currentUser.email || "", hoTen: adminData.hoTen || "", soDienThoai: adminData.soDienThoai || "", luongCung: adminData.luongCung || 0, thuongChuyenCan: adminData.thuongChuyenCan || 0, role: "admin" }); setRole("admin");
          } else {
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
              const data = userSnap.data();
              setHoSoCuaToi({ id: currentUser.uid, email: data.email || currentUser.email || "", hoTen: data.hoTen || "", soDienThoai: data.soDienThoai || "", luongCung: data.luongCung || 0, thuongChuyenCan: data.thuongChuyenCan || 0, role: data.role === "admin" ? "admin" : "staff" }); setRole(data.role === "admin" ? "admin" : "staff");
            } else { setHoSoCuaToi(null); setRole("staff"); }
          }
        } else { setHoSoCuaToi(null); setRole("staff"); }
      } catch (error) { toast.error("Có lỗi đường truyền!"); } finally { setDangTai(false); }
    });
    return () => unsub();
  }, []);

  const themThuHuong = async (uid: string, email: string, hoTen: string, ngayThuHuong: string, moTa: string, soTienStr: string) => {
    if (!ngayThuHuong || !moTa || !soTienStr) { toast.error("Nhập đủ thông tin"); return; }
    try { await addDoc(collection(db, "thuHuong"), { uid, email, hoTen, ngay: ngayThuHuong, moTa, soTien: chuyenTienVeSo(soTienStr) }); toast.success("Đã lưu báo cáo!"); } catch (error) { toast.error("Lỗi lưu thụ hưởng"); }
  };

  const xoaThuHuong = async (id: string) => { if (!confirm("Xóa khoản tiền này?")) return; await deleteDoc(doc(db, "thuHuong", id)); toast.success("Đã xóa khoản thụ hưởng"); };
  const dangNhap = async () => { if (!email || !matKhau) { toast.error("Nhập email và mật khẩu"); return; } try { await signInWithEmailAndPassword(auth, email, matKhau); } catch (error) { toast.error("Sai email hoặc mật khẩu"); } };
  const dangXuat = async () => { await signOut(auth); };

  const ngayHomNayStr = homNay();
  const ngayMaiStr = ngayMai(); 
  const isThueDoCheck = (loai: string) => loai && loai.toLowerCase().includes("thuê");
  
  const canTraHomNay = danhSachPhatSinh.filter((ps) => !ps.daTraDo && isThueDoCheck(ps.loai) && ps.ngayTra === ngayHomNayStr);
  const quaHan = danhSachPhatSinh.filter((ps) => !ps.daTraDo && isThueDoCheck(ps.loai) && ps.ngayTra && ps.ngayTra < ngayHomNayStr);
  const dangThue = danhSachPhatSinh.filter((ps) => !ps.daTraDo && isThueDoCheck(ps.loai) && ps.ngayTra && ps.ngayTra > ngayHomNayStr);
  
  const lichSuThue = danhSachPhatSinh
      .filter((ps) => ps.daTraDo && isThueDoCheck(ps.loai))
      .sort((a, b) => b.ngay.localeCompare(a.ngay));

  const danhDauDaTraDo = async (id: string) => { 
    try { 
      await updateDoc(doc(db, "phatSinh", id), { daTraDo: true }); 
      toast.success("✅ Đã xác nhận khách trả đồ thành công!"); 
    } catch (error: any) { 
      console.error("Chi tiết lỗi trả đồ:", error);
      if (error?.code === 'permission-denied') {
        toast.error("⚠️ Lỗi phân quyền Firebase! File Database Rules đang chặn nhân viên sửa dữ liệu.");
      } else {
        toast.error("Lỗi mạng: Không thể xác nhận trả đồ!"); 
      }
    } 
  };

  // =======================================================
  // QUÉT TOÀN BỘ CÔNG NỢ (LỊCH CHỤP + PHÁT SINH, MỌI KHOẢN > 0đ)
  // =======================================================
  const tatCaCongNoHome: KhoanNoHome[] = [];

  lichLamViec.forEach((item) => {
    if (!item.id || item.trangThai === "Hủy lịch") return;
    const tongTien = Number(item.giaTien || 0) + Number((item as any).tienDichVuThem || 0);
    if (tongTien <= 0) return;

    let tienDaThu = 0;
    if (item.danhSachThanhToan && item.danhSachThanhToan.length > 0) {
      tienDaThu = item.danhSachThanhToan.reduce((a, b) => a + (Number(b.soTien) || 0), 0);
    } else {
      tienDaThu = Number(item.tienCoc || 0) + Number(item.tienThanhToanThem || 0);
    }

    const conNo = tongTien - tienDaThu;
    if (conNo <= 0) return;

    const ngayHan = (item as any).ngayCuoi || item.ngay || ngayHomNayStr;
    const mucDo: "quaHan" | "homNay" | "sapToi" =
      ngayHan < ngayHomNayStr ? "quaHan" : ngayHan === ngayHomNayStr ? "homNay" : "sapToi";

    tatCaCongNoHome.push({
      uniqueKey: `lich_${item.id}`,
      loaiNguon: "lich",
      docId: item.id,
      tenKhach: item.tenKhach || "Khách hàng",
      moTa: `${item.theLoai || "Lịch chụp"}${(item as any).goiChup ? ` • ${(item as any).goiChup}` : ""}`,
      ngayHan,
      tongTien,
      daThu: tienDaThu,
      conNo,
      mucDo,
      rawLich: item
    });
  });

  danhSachPhatSinh.forEach((ps) => {
    if (!ps.id) return;
    const tongTien = Number(ps.soTien || 0);
    if (tongTien <= 0) return;
    const dsTT = (ps as any).danhSachThanhToan;
    if (!Array.isArray(dsTT)) return;

    const tienDaThu = dsTT.reduce((a: number, b: any) => a + (Number(b.soTien) || 0), 0);
    const conNo = tongTien - tienDaThu;
    if (conNo <= 0) return;

    const ngayHan = (ps as any).ngayLay || ps.ngayTra || ps.ngay || ngayHomNayStr;
    const mucDo: "quaHan" | "homNay" | "sapToi" =
      ngayHan < ngayHomNayStr ? "quaHan" : ngayHan === ngayHomNayStr ? "homNay" : "sapToi";

    tatCaCongNoHome.push({
      uniqueKey: `ps_${ps.id}`,
      loaiNguon: "phatSinh",
      docId: ps.id,
      tenKhach: ps.tenKhach || "Khách phát sinh",
      moTa: `Phát sinh • ${ps.loai || "Dịch vụ thêm"}`,
      ngayHan,
      tongTien,
      daThu: tienDaThu,
      conNo,
      mucDo,
      rawPhatSinh: ps
    });
  });

  const thuTuNo = { quaHan: 0, homNay: 1, sapToi: 2 };
  tatCaCongNoHome.sort((a, b) => {
    if (thuTuNo[a.mucDo] !== thuTuNo[b.mucDo]) return thuTuNo[a.mucDo] - thuTuNo[b.mucDo];
    return a.ngayHan.localeCompare(b.ngayHan);
  });

  const congNoCanThuNgay = tatCaCongNoHome.filter(x => x.mucDo === "quaHan" || x.mucDo === "homNay");
  const dsCongNoHienThiHome = tabNoHome === "canThuNgay" ? congNoCanThuNgay : tatCaCongNoHome;
  const tongTienCanThuNgay = congNoCanThuNgay.reduce((s, x) => s + x.conNo, 0);
  const tongTienNoToanBo = tatCaCongNoHome.reduce((s, x) => s + x.conNo, 0);

  const moModalThuNoHome = (item: KhoanNoHome) => {
    setThuNoItem(item);
    setSoTienThuNo(formatTienInput(String(item.conNo)));
    setPhuongThucThuNo("Chuyển khoản");
  };

  const xacNhanThuDuTien = async () => {
    if (!laAdmin || !thuNoItem || dangLuuThuNo) {
      if (!laAdmin) toast.error("Chỉ Admin mới được xác nhận tiền!");
      return;
    }

    const soTienNum = chuyenTienVeSo(soTienThuNo);
    if (soTienNum <= 0) { toast.error("Vui lòng nhập số tiền thu!"); return; }
    if (soTienNum > thuNoItem.conNo) { toast.error("Số tiền nhập vượt quá số còn nợ!"); return; }

    setDangLuuThuNo(true);
    try {
      const newThanhToan = {
        idStr: Date.now().toString(),
        soTien: soTienNum,
        ngay: homNay(),
        phuongThuc: phuongThucThuNo,
        daNopTien: false
      };

      if (thuNoItem.loaiNguon === "lich" && thuNoItem.rawLich) {
        const l = thuNoItem.rawLich;
        let existingList: any[] = [];
        if (l.danhSachThanhToan && l.danhSachThanhToan.length > 0) {
          existingList = [...l.danhSachThanhToan];
        } else {
          if (Number(l.tienCoc || 0) > 0) {
            existingList.push({
              idStr: "c1",
              soTien: Number(l.tienCoc || 0),
              phuongThuc: l.phuongThucCoc || "Chuyển khoản",
              ngay: l.ngayGhiNhanCoc || l.ngay || ngayHomNayStr,
              daNopTien: Boolean((l as any).daNopTienCoc)
            });
          }
          if (Number(l.tienThanhToanThem || 0) > 0) {
            existingList.push({
              idStr: "c2",
              soTien: Number(l.tienThanhToanThem || 0),
              phuongThuc: l.phuongThucThanhToanThem || "Chuyển khoản",
              ngay: l.ngayThanhToanThem || l.ngay || ngayHomNayStr,
              daNopTien: Boolean((l as any).daNopTienThanhToanThem)
            });
          }
        }
        existingList.push(newThanhToan);

        await updateDoc(doc(db, "lichStudio", thuNoItem.docId), { 
          tienCoc: 0, 
          tienThanhToanThem: 0, 
          danhSachThanhToan: existingList
        });
      } else if (thuNoItem.loaiNguon === "phatSinh" && thuNoItem.rawPhatSinh) {
        const ps = thuNoItem.rawPhatSinh;
        const existingList = Array.isArray((ps as any).danhSachThanhToan)
          ? [...(ps as any).danhSachThanhToan]
          : [];
        existingList.push(newThanhToan);
        const allCashSigned = existingList.every((t: any) => t.phuongThuc !== "Tiền mặt" || t.daNopTien);

        await updateDoc(doc(db, "phatSinh", thuNoItem.docId), {
          danhSachThanhToan: existingList,
          daNopTien: allCashSigned
        });
      }

      toast.success(`✅ Đã thu ${formatTienInput(String(soTienNum))}đ thành công!`);
      setThuNoItem(null);
    } catch (error) {
      toast.error("Lỗi hệ thống khi cập nhật!");
    } finally {
      setDangLuuThuNo(false);
    }
  };

  const luuGoiDichVu = async () => {
    if (!tenGoiMoi || !giaGoiMoi) { toast.error("Vui lòng nhập tên gói và giá!"); return; }
    try {
      const dataToSave = { tenGoi: tenGoiMoi, theLoai: theLoaiGoiMoi, chiTiet: chiTietGoiMoi, giaTien: chuyenTienVeSo(giaGoiMoi) || 0 };
      if (dangSuaGoi) { 
        await updateDoc(doc(db, "goiDichVu", dangSuaGoi), dataToSave); 
        toast.success("Cập nhật thành công!"); setDangSuaGoi(null); 
      } else { 
        await addDoc(collection(db, "goiDichVu"), dataToSave); 
        toast.success("Thêm gói thành công!"); 
      }
      setTenGoiMoi(""); setChiTietGoiMoi(""); setGiaGoiMoi(""); setTheLoaiGoiMoi("Chụp ảnh cưới");
    } catch(e) { toast.error("Lỗi mạng!"); }
  };
  const xoaGoiDichVu = async (id: string) => { if (confirm("Chắc chắn xóa gói chụp mẫu này?")) await deleteDoc(doc(db, "goiDichVu", id)); };

  const luuSanPhamPhu = async () => {
    if (!tenSanPhamMoi || !giaSanPhamMoi) { toast.error("Vui lòng nhập Tên và Giá sản phẩm!"); return; }
    try {
      const dataToSave = { tenSanPham: tenSanPhamMoi, giaTien: chuyenTienVeSo(giaSanPhamMoi) || 0 };
      if (dangSuaSanPham) {
        await updateDoc(doc(db, "sanPhamPhu", dangSuaSanPham), dataToSave);
        toast.success("Cập nhật giá thành công!"); setDangSuaSanPham(null);
      } else {
        await addDoc(collection(db, "sanPhamPhu"), dataToSave);
        toast.success("Thêm sản phẩm mới thành công!");
      }
      setTenSanPhamMoi(""); setGiaSanPhamMoi("");
    } catch(e) { toast.error("Lỗi mạng!"); }
  }
  const xoaSanPhamPhu = async (id: string) => { if (confirm("Chắc chắn xóa mức giá sản phẩm này?")) await deleteDoc(doc(db, "sanPhamPhu", id)); };

  const tenCuaToi = hoSoCuaToi?.hoTen || hoSoCuaToi?.email?.split('@')[0] || "";
  
  const viecCuaToiHomNay = lichLamViec.filter(lich => {
    if (lich.ngay !== ngayHomNayStr) return false;
    const phanCong = (lich as any).phanCong;
    if (!phanCong) return false;
    return Object.values(phanCong).includes(tenCuaToi);
  }).sort((a, b) => a.gio.localeCompare(b.gio));

  const viecCuaToiNgayMai = lichLamViec.filter(lich => {
    if (lich.ngay !== ngayMaiStr) return false;
    const phanCong = (lich as any).phanCong;
    if (!phanCong) return false;
    return Object.values(phanCong).includes(tenCuaToi);
  }).sort((a, b) => a.gio.localeCompare(b.gio));

  const danhSachViecHienThi = tabViecCuaToi === "homNay" ? viecCuaToiHomNay : viecCuaToiNgayMai;

  let tmChuaNop = 0;
  let tmDaNop = 0;
  let ckHomNay = 0;

  const lichUpdates: Record<string, any> = {};
  const phatSinhUpdates: string[] = [];
  const phatSinhArrayUpdates: Record<string, any> = {};
  const danhSachTienMatChoKy: KhoanSoQuy[] = [];
  const danhSachTienMatDaKy: KhoanSoQuy[] = [];
  const danhSachChuyenKhoanHomNay: KhoanSoQuy[] = [];

  if (laAdmin && tab === "home") {
      lichLamViec.forEach(l => {
          const moTaLich = `${l.theLoai || "Lịch chụp"}${(l as any).goiChup ? ` • ${(l as any).goiChup}` : ""}`;
          if (l.danhSachThanhToan && l.danhSachThanhToan.length > 0) {
              let modified = false;
              const newList = l.danhSachThanhToan.map((tt, idx) => {
                  const soTienNum = Number(tt.soTien || 0);
                  const ngayThu = tt.ngay || l.ngay || "";
                  if (soTienNum > 0) {
                      if (tt.phuongThuc === "Tiền mặt") {
                          if (tt.daNopTien) {
                              const ngayKy = (tt as any).ngayKyNhan;
                              if (ngayKy === ngayHomNayStr || (!ngayKy && ngayThu === ngayHomNayStr)) {
                                  tmDaNop += soTienNum;
                                  danhSachTienMatDaKy.push({
                                      uniqueKey: `daky_lich_${l.id}_${tt.idStr || idx}`,
                                      source: "lich_array",
                                      docId: l.id!,
                                      paymentIdStr: tt.idStr,
                                      paymentIndex: idx,
                                      tenKhach: l.tenKhach || "Khách hàng",
                                      moTa: moTaLich,
                                      ngay: ngayThu,
                                      soTien: soTienNum
                                  });
                              }
                          } else {
                              tmChuaNop += soTienNum; 
                              modified = true;
                              danhSachTienMatChoKy.push({
                                  uniqueKey: `lich_${l.id}_${tt.idStr || idx}`,
                                  source: "lich_array",
                                  docId: l.id!,
                                  paymentIdStr: tt.idStr,
                                  paymentIndex: idx,
                                  tenKhach: l.tenKhach || "Khách hàng",
                                  moTa: moTaLich,
                                  ngay: ngayThu,
                                  soTien: soTienNum
                              });
                              return { ...tt, daNopTien: true, ngayKyNhan: ngayHomNayStr };
                          }
                      } else if (tt.phuongThuc === "Chuyển khoản" && ngayThu === ngayHomNayStr) {
                          ckHomNay += soTienNum;
                          danhSachChuyenKhoanHomNay.push({
                              uniqueKey: `ck_lich_${l.id}_${tt.idStr || idx}`,
                              source: "lich_array",
                              docId: l.id!,
                              paymentIdStr: tt.idStr,
                              paymentIndex: idx,
                              tenKhach: l.tenKhach || "Khách hàng",
                              moTa: moTaLich,
                              ngay: ngayThu,
                              soTien: soTienNum
                          });
                      }
                  }
                  return tt;
              });
              if (modified) lichUpdates[l.id!] = { ...lichUpdates[l.id!], danhSachThanhToan: newList };
          } else {
              const tienCocNum = Number(l.tienCoc || 0);
              const ngayCoc = l.ngayGhiNhanCoc || l.ngay || "";
              if (tienCocNum > 0) {
                  if (l.phuongThucCoc === "Tiền mặt") {
                      if ((l as any).daNopTienCoc) {
                          const ngayKy = (l as any).ngayKyNhanCoc;
                          if (ngayKy === ngayHomNayStr || (!ngayKy && ngayCoc === ngayHomNayStr)) {
                              tmDaNop += tienCocNum;
                              danhSachTienMatDaKy.push({
                                  uniqueKey: `daky_lich_coc_${l.id}`,
                                  source: "lich_legacy_coc",
                                  docId: l.id!,
                                  tenKhach: l.tenKhach || "Khách hàng",
                                  moTa: `Tiền cọc • ${l.theLoai || "Lịch chụp"}`,
                                  ngay: ngayCoc,
                                  soTien: tienCocNum
                              });
                          }
                      } else {
                          tmChuaNop += tienCocNum; 
                          if (!lichUpdates[l.id!]) lichUpdates[l.id!] = {}; 
                          lichUpdates[l.id!].daNopTienCoc = true;
                          lichUpdates[l.id!].ngayKyNhanCoc = ngayHomNayStr;
                          danhSachTienMatChoKy.push({
                              uniqueKey: `lich_coc_${l.id}`,
                              source: "lich_legacy_coc",
                              docId: l.id!,
                              tenKhach: l.tenKhach || "Khách hàng",
                              moTa: `Tiền cọc • ${l.theLoai || "Lịch chụp"}`,
                              ngay: ngayCoc,
                              soTien: tienCocNum
                          });
                      }
                  } else if (l.phuongThucCoc === "Chuyển khoản" && ngayCoc === ngayHomNayStr) {
                      ckHomNay += tienCocNum;
                      danhSachChuyenKhoanHomNay.push({
                          uniqueKey: `ck_lich_coc_${l.id}`,
                          source: "lich_legacy_coc",
                          docId: l.id!,
                          tenKhach: l.tenKhach || "Khách hàng",
                          moTa: `Tiền cọc • ${l.theLoai || "Lịch chụp"}`,
                          ngay: ngayCoc,
                          soTien: tienCocNum
                      });
                  }
              }
              const tienThemNum = Number(l.tienThanhToanThem || 0);
              const ngayThem = l.ngayThanhToanThem || l.ngay || "";
              if (tienThemNum > 0) {
                  if (l.phuongThucThanhToanThem === "Tiền mặt") {
                      if ((l as any).daNopTienThanhToanThem) {
                          const ngayKy = (l as any).ngayKyNhanThanhToanThem;
                          if (ngayKy === ngayHomNayStr || (!ngayKy && ngayThem === ngayHomNayStr)) {
                              tmDaNop += tienThemNum;
                              danhSachTienMatDaKy.push({
                                  uniqueKey: `daky_lich_them_${l.id}`,
                                  source: "lich_legacy_them",
                                  docId: l.id!,
                                  tenKhach: l.tenKhach || "Khách hàng",
                                  moTa: `Thanh toán thêm • ${l.theLoai || "Lịch chụp"}`,
                                  ngay: ngayThem,
                                  soTien: tienThemNum
                              });
                          }
                      } else {
                          tmChuaNop += tienThemNum; 
                          if (!lichUpdates[l.id!]) lichUpdates[l.id!] = {}; 
                          lichUpdates[l.id!].daNopTienThanhToanThem = true;
                          lichUpdates[l.id!].ngayKyNhanThanhToanThem = ngayHomNayStr;
                          danhSachTienMatChoKy.push({
                              uniqueKey: `lich_them_${l.id}`,
                              source: "lich_legacy_them",
                              docId: l.id!,
                              tenKhach: l.tenKhach || "Khách hàng",
                              moTa: `Thanh toán thêm • ${l.theLoai || "Lịch chụp"}`,
                              ngay: ngayThem,
                              soTien: tienThemNum
                          });
                      }
                  } else if (l.phuongThucThanhToanThem === "Chuyển khoản" && ngayThem === ngayHomNayStr) {
                      ckHomNay += tienThemNum;
                      danhSachChuyenKhoanHomNay.push({
                          uniqueKey: `ck_lich_them_${l.id}`,
                          source: "lich_legacy_them",
                          docId: l.id!,
                          tenKhach: l.tenKhach || "Khách hàng",
                          moTa: `Thanh toán thêm • ${l.theLoai || "Lịch chụp"}`,
                          ngay: ngayThem,
                          soTien: tienThemNum
                      });
                  }
              }
          }
      });

      danhSachPhatSinh.forEach(ps => {
          const moTaPs = `Phát sinh • ${ps.loai || "Dịch vụ thêm"}`;
          const dsTT = (ps as any).danhSachThanhToan;
          if (Array.isArray(dsTT)) {
              let modified = false;
              const newList = dsTT.map((tt: any, idx: number) => {
                  const soTienNum = Number(tt.soTien || 0);
                  const ngayThu = tt.ngay || ps.ngay || "";
                  if (soTienNum > 0) {
                      if (tt.phuongThuc === "Tiền mặt") {
                          if (tt.daNopTien) {
                              const ngayKy = tt.ngayKyNhan;
                              if (ngayKy === ngayHomNayStr || (!ngayKy && ngayThu === ngayHomNayStr)) {
                                  tmDaNop += soTienNum;
                                  danhSachTienMatDaKy.push({
                                      uniqueKey: `daky_ps_${ps.id}_${tt.idStr || idx}`,
                                      source: "phatSinh_array",
                                      docId: ps.id!,
                                      paymentIdStr: tt.idStr,
                                      paymentIndex: idx,
                                      tenKhach: ps.tenKhach || "Khách phát sinh",
                                      moTa: moTaPs,
                                      ngay: ngayThu,
                                      soTien: soTienNum
                                  });
                              }
                          } else {
                              tmChuaNop += soTienNum;
                              modified = true;
                              danhSachTienMatChoKy.push({
                                  uniqueKey: `ps_${ps.id}_${tt.idStr || idx}`,
                                  source: "phatSinh_array",
                                  docId: ps.id!,
                                  paymentIdStr: tt.idStr,
                                  paymentIndex: idx,
                                  tenKhach: ps.tenKhach || "Khách phát sinh",
                                  moTa: moTaPs,
                                  ngay: ngayThu,
                                  soTien: soTienNum
                              });
                              return { ...tt, daNopTien: true, ngayKyNhan: ngayHomNayStr };
                          }
                      } else if (tt.phuongThuc === "Chuyển khoản" && ngayThu === ngayHomNayStr) {
                          ckHomNay += soTienNum;
                          danhSachChuyenKhoanHomNay.push({
                              uniqueKey: `ck_ps_${ps.id}_${tt.idStr || idx}`,
                              source: "phatSinh_array",
                              docId: ps.id!,
                              paymentIdStr: tt.idStr,
                              paymentIndex: idx,
                              tenKhach: ps.tenKhach || "Khách phát sinh",
                              moTa: moTaPs,
                              ngay: ngayThu,
                              soTien: soTienNum
                          });
                      }
                  }
                  return tt;
              });
              if (modified) phatSinhArrayUpdates[ps.id!] = { danhSachThanhToan: newList, daNopTien: true };
          } else {
              const soTienNum = Number(ps.soTien || 0);
              const ngayThu = ps.ngay || "";
              if (soTienNum > 0) {
                  if (ps.phuongThuc === "Tiền mặt") {
                      if (ps.daNopTien) {
                          const ngayKy = (ps as any).ngayKyNhan;
                          if (ngayKy === ngayHomNayStr || (!ngayKy && ngayThu === ngayHomNayStr)) {
                              tmDaNop += soTienNum;
                              danhSachTienMatDaKy.push({
                                  uniqueKey: `daky_ps_${ps.id}`,
                                  source: "phatSinh",
                                  docId: ps.id!,
                                  tenKhach: ps.tenKhach || "Khách phát sinh",
                                  moTa: moTaPs,
                                  ngay: ngayThu,
                                  soTien: soTienNum
                              });
                          }
                      } else {
                          tmChuaNop += soTienNum; 
                          phatSinhUpdates.push(ps.id!); 
                          danhSachTienMatChoKy.push({
                              uniqueKey: `ps_${ps.id}`,
                              source: "phatSinh",
                              docId: ps.id!,
                              tenKhach: ps.tenKhach || "Khách phát sinh",
                              moTa: moTaPs,
                              ngay: ngayThu,
                              soTien: soTienNum
                          });
                      }
                  } else if (ps.phuongThuc === "Chuyển khoản" && ngayThu === ngayHomNayStr) {
                      ckHomNay += soTienNum;
                      danhSachChuyenKhoanHomNay.push({
                          uniqueKey: `ck_ps_${ps.id}`,
                          source: "phatSinh",
                          docId: ps.id!,
                          tenKhach: ps.tenKhach || "Khách phát sinh",
                          moTa: moTaPs,
                          ngay: ngayThu,
                          soTien: soTienNum
                      });
                  }
              }
          }
      });

      danhSachTienMatChoKy.sort((a, b) => b.ngay.localeCompare(a.ngay));
      danhSachTienMatDaKy.sort((a, b) => b.ngay.localeCompare(a.ngay));
      danhSachChuyenKhoanHomNay.sort((a, b) => b.ngay.localeCompare(a.ngay));
  }

  const kyNhanTungKhoan = async (item: KhoanSoQuy) => {
    if (dangKyId) return;
    setDangKyId(item.uniqueKey);
    try {
      if (item.source === "lich_array") {
        const targetLich = lichLamViec.find(l => l.id === item.docId);
        if (!targetLich || !targetLich.danhSachThanhToan) {
          toast.error("Không tìm thấy dữ liệu thanh toán!");
          return;
        }
        let matched = false;
        const updatedList = targetLich.danhSachThanhToan.map((tt, idx) => {
          if (!matched && ((item.paymentIdStr && tt.idStr === item.paymentIdStr) || (!item.paymentIdStr && idx === item.paymentIndex))) {
            matched = true;
            return { ...tt, daNopTien: true, ngayKyNhan: ngayHomNayStr };
          }
          return tt;
        });
        await updateDoc(doc(db, "lichStudio", item.docId), { danhSachThanhToan: updatedList });
      } else if (item.source === "lich_legacy_coc") {
        await updateDoc(doc(db, "lichStudio", item.docId), { daNopTienCoc: true, ngayKyNhanCoc: ngayHomNayStr });
      } else if (item.source === "lich_legacy_them") {
        await updateDoc(doc(db, "lichStudio", item.docId), { daNopTienThanhToanThem: true, ngayKyNhanThanhToanThem: ngayHomNayStr });
      } else if (item.source === "phatSinh_array") {
        const targetPs = danhSachPhatSinh.find(p => p.id === item.docId);
        const dsTT = (targetPs as any)?.danhSachThanhToan;
        if (!targetPs || !Array.isArray(dsTT)) {
          toast.error("Không tìm thấy dữ liệu thanh toán!");
          return;
        }
        let matched = false;
        const updatedList = dsTT.map((tt: any, idx: number) => {
          if (!matched && ((item.paymentIdStr && tt.idStr === item.paymentIdStr) || (!item.paymentIdStr && idx === item.paymentIndex))) {
            matched = true;
            return { ...tt, daNopTien: true, ngayKyNhan: ngayHomNayStr };
          }
          return tt;
        });
        const allCashSigned = updatedList.every((tt: any) => tt.phuongThuc !== "Tiền mặt" || tt.daNopTien);
        await updateDoc(doc(db, "phatSinh", item.docId), { danhSachThanhToan: updatedList, daNopTien: allCashSigned });
      } else if (item.source === "phatSinh") {
        await updateDoc(doc(db, "phatSinh", item.docId), { daNopTien: true, ngayKyNhan: ngayHomNayStr });
      }
      toast.success(`Đã ký nhận ${formatTienInput(String(item.soTien))}đ của ${item.tenKhach}!`);
    } catch (error) {
      console.error(error);
      toast.error("Lỗi khi ký nhận khoản này!");
    } finally {
      setDangKyId(null);
    }
  };

  const kyNhanBanGiaoTienMat = async () => {
    if (dangKyId) return;
    if (!confirm(`Sếp xác nhận KÝ NHẬN toàn bộ ${danhSachTienMatChoKy.length} khoản với tổng số tiền mặt: ${formatTienInput(String(tmChuaNop))}đ?`)) return;
    setDangKyId("ALL");
    try {
        for (const [id, updateData] of Object.entries(lichUpdates)) {
            await updateDoc(doc(db, "lichStudio", id), updateData);
        }
        for (const id of phatSinhUpdates) {
            await updateDoc(doc(db, "phatSinh", id), { daNopTien: true, ngayKyNhan: ngayHomNayStr });
        }
        for (const [id, updateData] of Object.entries(phatSinhArrayUpdates)) {
            await updateDoc(doc(db, "phatSinh", id), updateData);
        }
        toast.success("Đã ký nhận toàn bộ tiền mặt thành công!");
        setModalSoQuy("daKy");
    } catch (error) {
        toast.error("Lỗi khi ký nhận!");
    } finally {
        setDangKyId(null);
    }
  };

  const goiDichVuĐaNhom = danhSachGoiDichVu.reduce((acc, goi) => {
    const loai = (goi as any).theLoai || "Khác";
    if (!acc[loai]) acc[loai] = [];
    acc[loai].push(goi);
    return acc;
  }, {} as Record<string, GoiDichVu[]>);

  const nutMenu = [
    { key: "home", icon: Home, label: "Trang chủ", color: "text-blue-600", bg: "bg-blue-50", adminOnly: false },
    { key: "lich", icon: CalendarDays, label: "Lịch chụp", color: "text-indigo-600", bg: "bg-indigo-50", adminOnly: false },
    { key: "phatSinh", icon: Wallet, label: "Dịch vụ thêm", color: "text-emerald-600", bg: "bg-emerald-50", adminOnly: false },
    { key: "tinhTrangKH", icon: Layers, label: "Kho Đồ", color: "text-amber-600", bg: "bg-amber-50", adminOnly: false },
    { key: "chamCong", icon: Users, label: "Nhân sự & Lương", color: "text-teal-600", bg: "bg-teal-50", adminOnly: false },
    { key: "khachHang", icon: UserCheck, label: "Khách hàng", color: "text-amber-600", bg: "bg-amber-50", adminOnly: true },
    { key: "thongKe", icon: PieChart, label: "Kế toán", color: "text-rose-600", bg: "bg-rose-50", adminOnly: true },
  ] as const;

  const dsHienThiSoQuy =
    modalSoQuy === "choKy"
      ? danhSachTienMatChoKy
      : modalSoQuy === "daKy"
      ? danhSachTienMatDaKy
      : danhSachChuyenKhoanHomNay;

  const tongTienModalSoQuy =
    modalSoQuy === "choKy"
      ? tmChuaNop
      : modalSoQuy === "daKy"
      ? tmDaNop
      : ckHomNay;

  if (dangTai) return <div className="min-h-screen flex items-center justify-center font-bold text-slate-500">Đang tải dữ liệu...</div>;
  if (!user) { 
    return ( 
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-[2rem] shadow-xl shadow-blue-100/50 p-8 w-full max-w-sm border border-white">
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6"><Users size={32} strokeWidth={2} /></div>
          <h1 className="text-2xl font-black mb-2 text-center text-slate-800 tracking-tight">Suri Wedding</h1>
          <p className="text-slate-500 text-sm font-medium text-center mb-8">Đăng nhập hệ thống quản lý</p>
          <div className="grid gap-4">
            <div><label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide ml-1 mb-1.5 block">Email</label><input type="email" placeholder="Nhập email..." value={email} onChange={(e) => setEmail(e.target.value)} className="bg-slate-50 border border-transparent p-4 rounded-xl w-full text-slate-900 font-bold focus:bg-white focus:border-blue-200 focus:ring-4 focus:ring-blue-50 outline-none transition-all" /></div>
            <div><label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide ml-1 mb-1.5 block">Mật khẩu</label><input type="password" placeholder="Nhập mật khẩu..." value={matKhau} onChange={(e) => setMatKhau(e.target.value)} className="bg-slate-50 border border-transparent p-4 rounded-xl w-full text-slate-900 font-bold focus:bg-white focus:border-blue-200 focus:ring-4 focus:ring-blue-50 outline-none transition-all" /></div>
            <button onClick={dangNhap} className="bg-blue-600 text-white p-4 rounded-xl font-black shadow-lg shadow-blue-200 hover:bg-blue-700 active:scale-95 transition-all mt-2">Đăng Nhập</button>
          </div>
        </div>
      </div> 
    ); 
  }

  return (
    <div className="min-h-screen bg-slate-50 p-3 md:p-6 pb-28 font-sans">
      {coBanCapNhat && (
        <div className="bg-gradient-to-r from-amber-50 to-amber-100 border border-amber-200 p-3 rounded-2xl mb-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-sm z-50 relative">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-200 text-amber-700 rounded-full flex items-center justify-center animate-pulse"><RefreshCw size={20} /></div> 
            <div><div className="font-black text-amber-800 text-base">App có bản cập nhật!</div><div className="text-[11px] text-amber-700 font-medium">Vui lòng cập nhật ngay để app mượt mà nhất.</div></div>
          </div>
          <div className="flex gap-2">
            {laAdmin && (<button onClick={xacNhanPhatHanh} className="flex-1 md:flex-none bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md hover:bg-emerald-700 active:scale-95 transition-all">Phát hành</button>)}
            <button onClick={() => window.location.reload()} className="flex-1 md:flex-none bg-amber-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md hover:bg-amber-600 active:scale-95 transition-all">Cập nhật ngay</button>
          </div>
        </div>
      )}

      {/* MODAL CHI TIẾT SỔ QUỸ: CHỜ KÝ / ĐÃ KÝ / CHUYỂN KHOẢN */}
      {modalSoQuy && laAdmin && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[200] flex justify-center items-end sm:items-center sm:p-4 animate-fade-in">
          <div className="bg-slate-50 w-full sm:max-w-md max-h-[88vh] rounded-t-[2rem] sm:rounded-[2rem] shadow-2xl flex flex-col overflow-hidden border border-white">
            
            <div className="p-5 pb-3 bg-white border-b border-slate-200 shrink-0">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="text-lg font-black text-slate-800 tracking-tight flex items-center gap-2">
                    {modalSoQuy === "choKy" && <><HandCoins size={20} className="text-orange-500" /> Tiền mặt chờ ký</>}
                    {modalSoQuy === "daKy" && <><CheckCircle2 size={20} className="text-emerald-500" /> Tiền mặt đã ký nhận</>}
                    {modalSoQuy === "chuyenKhoan" && <><Landmark size={20} className="text-blue-500" /> Chuyển khoản hôm nay</>}
                  </h3>
                  <p className="text-xs font-bold text-slate-500 mt-0.5">
                    Tổng cộng:{" "}
                    <span className={`font-black ${modalSoQuy === "choKy" ? "text-orange-600" : modalSoQuy === "daKy" ? "text-emerald-600" : "text-blue-600"}`}>
                      {formatTienInput(String(tongTienModalSoQuy))}đ
                    </span>{" "}
                    ({dsHienThiSoQuy.length} khoản)
                  </p>
                </div>
                <button 
                  onClick={() => setModalSoQuy(null)} 
                  className="w-9 h-9 flex items-center justify-center bg-slate-100 rounded-full text-slate-500 hover:bg-rose-50 hover:text-rose-600 font-bold transition-all active:scale-95"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => setModalSoQuy("choKy")}
                  className={`py-2 rounded-lg text-[10px] font-black transition-all ${modalSoQuy === "choKy" ? "bg-white text-orange-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                >
                  Chờ ký ({danhSachTienMatChoKy.length})
                </button>
                <button
                  onClick={() => setModalSoQuy("daKy")}
                  className={`py-2 rounded-lg text-[10px] font-black transition-all ${modalSoQuy === "daKy" ? "bg-white text-emerald-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                >
                  Đã ký ({danhSachTienMatDaKy.length})
                </button>
                <button
                  onClick={() => setModalSoQuy("chuyenKhoan")}
                  className={`py-2 rounded-lg text-[10px] font-black transition-all ${modalSoQuy === "chuyenKhoan" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                >
                  CK ({danhSachChuyenKhoanHomNay.length})
                </button>
              </div>
            </div>

            <div className="p-4 overflow-y-auto custom-scrollbar flex-1 space-y-2.5">
              {dsHienThiSoQuy.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 ${modalSoQuy === "choKy" ? "bg-emerald-50 text-emerald-500" : modalSoQuy === "daKy" ? "bg-slate-100 text-slate-400" : "bg-blue-50 text-blue-400"}`}>
                    {modalSoQuy === "chuyenKhoan" ? <Landmark size={26} /> : <CheckCircle2 size={26} />}
                  </div>
                  <div className="font-black text-slate-700 text-sm">
                    {modalSoQuy === "choKy" && "Đã ký nhận hết tiền mặt!"}
                    {modalSoQuy === "daKy" && "Hôm nay chưa có khoản tiền mặt nào được ký."}
                    {modalSoQuy === "chuyenKhoan" && "Hôm nay chưa có khoản chuyển khoản nào."}
                  </div>
                </div>
              ) : (
                dsHienThiSoQuy.map((item) => {
                  const laNgayCu = item.ngay && item.ngay < ngayHomNayStr;
                  const isSigning = dangKyId === item.uniqueKey || dangKyId === "ALL";
                  const laPhatSinh = item.source === "phatSinh" || item.source === "phatSinh_array";

                  return (
                    <div key={item.uniqueKey} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex items-center justify-between gap-3 transition-all">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          <span className={`text-[9px] font-black px-2 py-0.5 rounded uppercase ${laPhatSinh ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-indigo-50 text-indigo-600 border border-indigo-100"}`}>
                            {laPhatSinh ? "Phát sinh" : "Lịch chụp"}
                          </span>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${laNgayCu ? "bg-rose-50 text-rose-600 border border-rose-100" : "bg-slate-100 text-slate-500"}`}>
                            {item.ngay ? item.ngay.split("-").reverse().join("/") : "Không rõ ngày"}
                            {modalSoQuy === "choKy" && laNgayCu ? " • Tồn cũ" : ""}
                            {modalSoQuy === "daKy" && laNgayCu ? " • Thu ngày cũ" : ""}
                          </span>
                        </div>
                        <div className="font-black text-slate-900 text-sm truncate">{item.tenKhach}</div>
                        <div className="text-[11px] font-medium text-slate-500 truncate mt-0.5">{item.moTa}</div>
                        <div className={`text-base font-black mt-1.5 ${modalSoQuy === "choKy" ? "text-orange-600" : modalSoQuy === "daKy" ? "text-emerald-600" : "text-blue-600"}`}>
                          +{formatTienInput(String(item.soTien))}đ
                        </div>
                      </div>

                      {modalSoQuy === "choKy" && (
                        <button
                          onClick={() => kyNhanTungKhoan(item)}
                          disabled={!!dangKyId}
                          className={`shrink-0 px-3.5 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shadow-sm ${
                            isSigning
                              ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                              : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-600 hover:text-white active:scale-95"
                          }`}
                        >
                          <CheckCircle2 size={15} />
                          {dangKyId === item.uniqueKey ? "Đang lưu..." : "Ký nhận"}
                        </button>
                      )}

                      {modalSoQuy === "daKy" && (
                        <span className="shrink-0 px-3 py-1.5 rounded-xl text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 size={13} /> Đã ký
                        </span>
                      )}

                      {modalSoQuy === "chuyenKhoan" && (
                        <span className="shrink-0 px-3 py-1.5 rounded-xl text-[10px] font-black bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                          <Landmark size={13} /> CK
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-4 bg-white border-t border-slate-200 flex gap-2.5 shrink-0">
              <button 
                onClick={() => setModalSoQuy(null)} 
                className={`${modalSoQuy === "choKy" && danhSachTienMatChoKy.length > 1 ? "px-5" : "flex-1"} py-3.5 bg-slate-100 text-slate-600 font-bold rounded-xl text-xs hover:bg-slate-200 active:scale-95 transition-all`}
              >
                Đóng
              </button>
              {modalSoQuy === "choKy" && danhSachTienMatChoKy.length > 1 && (
                <button
                  onClick={kyNhanBanGiaoTienMat}
                  disabled={!!dangKyId}
                  className="flex-1 py-3.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-black rounded-xl text-xs shadow-md shadow-orange-200 hover:from-orange-600 hover:to-amber-600 active:scale-95 transition-all disabled:opacity-50"
                >
                  {dangKyId === "ALL" ? "Đang xử lý..." : `KÝ TẤT CẢ (${danhSachTienMatChoKy.length} KHOẢN)`}
                </button>
              )}
            </div>

          </div>
        </div>
      )}

      {/* MODAL THU NỢ (LỊCH CHỤP & PHÁT SINH, THU ĐỦ HOẶC 1 PHẦN) */}
      {thuNoItem && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[200] flex justify-center items-center p-4 animate-fade-in">
          <div className="bg-white rounded-[2rem] p-6 w-full max-w-sm shadow-2xl">
            <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-3"><Banknote size={32} /></div>
            <h3 className="text-xl font-black text-slate-800 text-center mb-1">Xác nhận thu nợ</h3>
            <p className="text-xs font-bold text-slate-500 text-center mb-4">
              {thuNoItem.tenKhach} • <span className="text-rose-600">Còn nợ {formatTienInput(String(thuNoItem.conNo))}đ</span>
            </p>

            <div className="mb-4">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 block mb-1">Số tiền thu đợt này</label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  value={soTienThuNo}
                  onChange={(e) => setSoTienThuNo(formatTienInput(e.target.value))}
                  className="bg-slate-50 border border-slate-200 p-3.5 rounded-2xl w-full font-black text-emerald-600 text-xl pr-8 outline-none focus:border-rose-300"
                />
                <span className="absolute right-4 top-4 text-slate-400 font-bold">đ</span>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3 mb-6">
              <button type="button" onClick={() => setPhuongThucThuNo("Tiền mặt")} className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all active:scale-95 ${phuongThucThuNo === 'Tiền mặt' ? 'border-emerald-500 bg-emerald-50 text-emerald-600 shadow-md' : 'border-slate-100 bg-white text-slate-400 hover:bg-slate-50'}`}>
                <HandCoins size={28} className="mb-2" />
                <span className="text-xs font-black">Tiền mặt</span>
              </button>
              <button type="button" onClick={() => setPhuongThucThuNo("Chuyển khoản")} className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all active:scale-95 ${phuongThucThuNo === 'Chuyển khoản' ? 'border-blue-500 bg-blue-50 text-blue-600 shadow-md' : 'border-slate-100 bg-white text-slate-400 hover:bg-slate-50'}`}>
                <Landmark size={28} className="mb-2" />
                <span className="text-xs font-black">Chuyển khoản</span>
              </button>
            </div>
            
            <div className="flex gap-3">
              <button type="button" onClick={() => setThuNoItem(null)} className="flex-1 py-4 bg-slate-100 text-slate-600 font-black rounded-xl active:scale-95 transition-all">Hủy bỏ</button>
              <button type="button" disabled={dangLuuThuNo} onClick={xacNhanThuDuTien} className="flex-1 py-4 bg-rose-600 text-white font-black rounded-xl shadow-lg shadow-rose-200 hover:bg-rose-700 active:scale-95 transition-all disabled:opacity-50">
                {dangLuuThuNo ? "Đang lưu..." : "CHỐT SỔ"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center gap-3 mb-5 px-1">
        <div><h1 className="text-xl font-black text-slate-900 tracking-tight leading-tight">Suri Wedding</h1><p className="text-[11px] font-bold text-slate-500 mt-0.5">{tenCuaToi} • {laAdmin ? "Admin" : "Nhân viên"}</p></div>
        <button onClick={dangXuat} className="bg-white border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 w-9 h-9 rounded-full flex items-center justify-center transition-all active:scale-95 shadow-sm"><LogOut size={16} strokeWidth={2.5} /></button>
      </div>

      {tab === "home" && (
        <div className="animate-fade-in space-y-4">

          {laAdmin && (
             <div className="animate-fade-in">
               <h2 className="font-black text-[15px] mb-2 text-slate-800 ml-1 tracking-tight">Sổ quỹ hôm nay</h2>
               <div className="grid grid-cols-2 gap-2.5">
                  <div 
                    onClick={() => setModalSoQuy("choKy")}
                    className="col-span-2 bg-gradient-to-r from-orange-400 to-amber-500 rounded-2xl p-4 shadow-sm text-white relative overflow-hidden flex justify-between items-center border border-orange-300 cursor-pointer active:scale-[0.99] transition-all"
                  >
                      <div className="relative z-10">
                          <div className="text-[9px] font-black uppercase tracking-widest text-amber-100 mb-1">Két Tiền Mặt (Chờ Ký)</div>
                          <div className="text-2xl font-black leading-none">{formatTienInput(String(tmChuaNop))}đ</div>
                          {danhSachTienMatChoKy.length > 0 && (
                            <div className="text-[10px] font-bold text-amber-100 mt-1.5">
                              {danhSachTienMatChoKy.length} khoản chờ đối soát • Chạm để xem
                            </div>
                          )}
                      </div>
                      {tmChuaNop > 0 && (
                          <button 
                            onClick={(e) => { e.stopPropagation(); setModalSoQuy("choKy"); }} 
                            className="relative z-10 bg-white text-orange-600 font-black px-3 py-2 rounded-xl text-xs shadow-sm hover:scale-105 active:scale-95 transition-all flex items-center gap-1.5 border border-orange-100"
                          >
                            <HandCoins size={14}/> XEM & KÝ ({danhSachTienMatChoKy.length})
                          </button>
                      )}
                      <div className="absolute -right-2 -bottom-6 text-7xl opacity-10"><HandCoins/></div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalSoQuy("daKy")}
                    className="text-left bg-white rounded-2xl p-3 shadow-sm border border-slate-100 hover:border-emerald-200 active:scale-[0.98] transition-all relative overflow-hidden cursor-pointer"
                  >
                      <div className="text-[9px] font-black uppercase tracking-widest text-emerald-500 mb-1">Đã ký nhận</div>
                      <div className="text-lg font-black text-emerald-600 leading-none">{formatTienInput(String(tmDaNop))}đ</div>
                      <div className="text-[9px] font-bold text-slate-400 mt-1.5 relative z-10">{danhSachTienMatDaKy.length} khoản • Chạm xem</div>
                      <div className="absolute -right-2 -bottom-2 text-5xl text-emerald-50 opacity-60 pointer-events-none"><CheckCircle2/></div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalSoQuy("chuyenKhoan")}
                    className="text-left bg-white rounded-2xl p-3 shadow-sm border border-slate-100 hover:border-blue-200 active:scale-[0.98] transition-all relative overflow-hidden cursor-pointer"
                  >
                      <div className="text-[9px] font-black uppercase tracking-widest text-blue-500 mb-1">Chuyển Khoản</div>
                      <div className="text-lg font-black text-blue-600 leading-none">{formatTienInput(String(ckHomNay))}đ</div>
                      <div className="text-[9px] font-bold text-slate-400 mt-1.5 relative z-10">{danhSachChuyenKhoanHomNay.length} khoản • Chạm xem</div>
                      <div className="absolute -right-2 -bottom-2 text-5xl text-blue-50 opacity-60 pointer-events-none"><Landmark/></div>
                  </button>
               </div>
             </div>
          )}

          {(viecCuaToiHomNay.length > 0 || viecCuaToiNgayMai.length > 0) ? (
            <div className="bg-gradient-to-br from-indigo-500 to-blue-600 rounded-2xl p-4 shadow-md shadow-blue-200 text-white relative overflow-hidden">
              <div className="absolute -right-2 -top-2 text-7xl opacity-10 pointer-events-none">🎯</div>
              
              <div className="flex gap-1.5 mb-3 relative z-10 bg-black/10 p-1 rounded-xl w-fit">
                <button onClick={() => setTabViecCuaToi("homNay")} className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition-all ${tabViecCuaToi === 'homNay' ? 'bg-white text-indigo-600 shadow-sm' : 'text-white/80 hover:text-white'}`}>
                  Hôm nay ({viecCuaToiHomNay.length})
                </button>
                <button onClick={() => setTabViecCuaToi("ngayMai")} className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition-all ${tabViecCuaToi === 'ngayMai' ? 'bg-white text-indigo-600 shadow-sm' : 'text-white/80 hover:text-white'}`}>
                  Ngày mai ({viecCuaToiNgayMai.length})
                </button>
              </div>
              
              <div className="flex flex-col gap-2 relative z-10">
                {danhSachViecHienThi.length > 0 ? danhSachViecHienThi.map(lich => {
                  const phanCong = (lich as any).phanCong || {};
                  const nhiemVuCuaToi = Object.entries(phanCong).filter(([role, name]) => name === tenCuaToi).map(([role]) => role); 
                  return (
                    <div key={lich.id} className="bg-white/20 backdrop-blur-md border border-white/30 rounded-xl p-3 flex flex-col gap-1.5">
                      <div className="flex justify-between items-start"><span className="bg-white text-blue-700 text-[10px] font-black px-2 py-0.5 rounded-md shadow-sm">⏰ {lich.gio}</span><span className="text-[9px] font-bold bg-black/20 px-1.5 py-0.5 rounded uppercase text-blue-50">{lich.theLoai}</span></div>
                      <div className="font-black text-lg leading-tight drop-shadow-sm">{lich.tenKhach}</div>
                      <div className="text-[10px] font-medium text-blue-50 flex items-center gap-1 flex-wrap mt-0.5"><span className="opacity-80">Nhiệm vụ:</span> <span className="font-bold text-white bg-white/20 border border-white/20 px-1.5 py-0.5 rounded">{nhiemVuCuaToi.join(", ")}</span></div>
                    </div>
                  )
                }) : (
                  <div className="text-center py-5 bg-white/10 rounded-xl border border-white/20"><div className="text-2xl mb-1 opacity-50">🏝️</div><div className="text-[10px] font-medium text-blue-100">Chưa có phân công.</div></div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-50 border border-emerald-100 text-emerald-500 rounded-xl flex items-center justify-center text-xl shrink-0">🏝️</div>
              <div><div className="font-black text-slate-800 text-sm">Không có ca chụp</div><div className="text-[11px] font-medium text-slate-500 mt-0.5 leading-relaxed">Bạn có thể nghỉ ngơi!</div></div>
            </div>
          )}

          {/* BÁO ĐỘNG CÔNG NỢ TOÀN STUDIO (QUÉT ĐỦ LỊCH CHỤP + PHÁT SINH) */}
          {tatCaCongNoHome.length > 0 && (
            <div className="bg-white border-2 border-rose-200 p-3.5 rounded-2xl shadow-sm relative overflow-hidden transition-all duration-300">
              <div className="absolute right-[-5px] top-[-15px] text-7xl opacity-5 pointer-events-none">💸</div>
              <button onClick={() => setShowKhachNo(!showKhachNo)} className="w-full flex justify-between items-center relative z-10 text-left outline-none">
                <div>
                  <h2 className="font-black text-[15px] text-rose-600 tracking-tight flex items-center gap-1.5">
                    <Banknote size={20} /> Công Nợ Phải Thu ({congNoCanThuNgay.length > 0 ? `${congNoCanThuNgay.length} cần thu` : `${tatCaCongNoHome.length} đang cọc`})
                  </h2>
                  <div className="text-[10px] font-bold text-slate-500 mt-0.5">
                    Quá hạn & hôm nay: <span className="text-rose-600 font-black">{formatTienInput(String(tongTienCanThuNgay))}đ</span> • Tổng tất cả: <span className="text-slate-700 font-black">{formatTienInput(String(tongTienNoToanBo))}đ</span>
                  </div>
                </div>
                <div className="bg-rose-50 text-rose-600 p-1.5 rounded-full transition-transform shrink-0">{showKhachNo ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</div>
              </button>

              {showKhachNo && (
                <div className="relative z-10 mt-3 animate-fade-in">
                  <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl mb-3">
                    <button
                      type="button"
                      onClick={() => setTabNoHome("canThuNgay")}
                      className={`py-1.5 rounded-lg text-[10px] font-black transition-all ${tabNoHome === "canThuNgay" ? "bg-white text-rose-600 shadow-sm" : "text-slate-500"}`}
                    >
                      🔴 Quá hạn & Hôm nay ({congNoCanThuNgay.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTabNoHome("tatCa")}
                      className={`py-1.5 rounded-lg text-[10px] font-black transition-all ${tabNoHome === "tatCa" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500"}`}
                    >
                      📋 Tất cả ({tatCaCongNoHome.length})
                    </button>
                  </div>

                  {dsCongNoHienThiHome.length === 0 ? (
                    <div className="text-center py-4 text-xs font-bold text-emerald-600 bg-emerald-50 rounded-xl border border-emerald-100">
                      Không có khoản nào quá hạn hoặc đến hạn hôm nay!
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2 max-h-[340px] overflow-y-auto custom-scrollbar pr-0.5">
                      {dsCongNoHienThiHome.map(item => (
                        <div key={item.uniqueKey} className={`border p-3 rounded-xl flex justify-between items-center transition-all hover:shadow-sm ${item.mucDo === "quaHan" ? "bg-rose-50 border-rose-100" : item.mucDo === "homNay" ? "bg-amber-50 border-amber-100" : "bg-slate-50 border-slate-200"}`}>
                          <div 
                            className="min-w-0 pr-2 cursor-pointer hover:opacity-70 transition-opacity flex-1"
                            onClick={() => {
                              if (item.loaiNguon === "lich" && item.rawLich) {
                                setLichChuyenTuHome(item.rawLich);
                                setTab("lich");
                              } else {
                                setTab("phatSinh");
                              }
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                          >
                            <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                              <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase ${item.loaiNguon === "lich" ? "bg-indigo-100 text-indigo-700" : "bg-emerald-100 text-emerald-700"}`}>
                                {item.loaiNguon === "lich" ? "Lịch" : "Phát sinh"}
                              </span>
                              <span className={`text-[8px] font-black px-1.5 py-0.5 rounded ${item.mucDo === "quaHan" ? "bg-rose-600 text-white" : item.mucDo === "homNay" ? "bg-amber-500 text-white" : "bg-white text-slate-500 border border-slate-200"}`}>
                                {item.mucDo === "homNay" ? "Hạn hôm nay" : `Hạn: ${item.ngayHan.split('-').reverse().join('/')}`}
                              </span>
                            </div>
                            <div className="font-black text-sm text-slate-900 leading-tight truncate">{item.tenKhach}</div>
                            <div className="text-[10px] font-medium text-slate-500 truncate">{item.moTa}</div>
                            <div className="text-xs font-black text-rose-600 mt-0.5">
                              Nợ: {formatTienInput(String(item.conNo))}đ <span className="text-[9px] font-bold text-slate-400">(Đã thu {formatTienInput(String(item.daThu))}đ)</span>
                            </div>
                          </div>
                          {laAdmin && (
                            <button onClick={(e) => { e.stopPropagation(); moModalThuNoHome(item); }} className="bg-rose-600 text-white text-[10px] font-black px-3 py-2.5 rounded-lg shadow-sm hover:bg-rose-700 active:scale-95 transition-all shrink-0 ml-1">Thu</button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {laAdmin && (
                    <button
                      type="button"
                      onClick={() => { setTab("thongKe"); setSubTabThongKe("baoCao"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                      className="w-full mt-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-[11px] font-black transition-all"
                    >
                      Mở Báo Cáo Công Nợ Chi Tiết →
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2 px-1"><h2 className="font-black text-[15px] text-slate-800 tracking-tight">Tình trạng hôm nay</h2></div>
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-1.5 flex items-center justify-between">
              <button onClick={() => { setTab("lich"); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="flex-1 flex flex-col items-center p-2 rounded-xl hover:bg-slate-50 transition-all active:scale-95 group"><div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform"><CalendarDays size={16} strokeWidth={2.5} /></div><div className="text-xl font-black text-slate-800 leading-none mb-1">{lichLamViec.filter((item) => item.ngay === homNay()).length}</div><div className="text-[8px] font-bold text-slate-400 uppercase tracking-wider text-center">Lịch Chụp</div></button>
              <div className="w-[1px] h-10 bg-slate-100"></div>
              <button onClick={() => { setTab("tinhTrangKH"); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="flex-1 flex flex-col items-center p-2 rounded-xl hover:bg-slate-50 transition-all active:scale-95 group relative">{canTraHomNay.length > 0 && <span className="absolute top-1 right-3 w-1.5 h-1.5 bg-amber-500 rounded-full animate-ping"></span>}<div className={`w-8 h-8 rounded-full flex items-center justify-center mb-1.5 transition-transform group-hover:scale-110 ${canTraHomNay.length > 0 ? "bg-amber-100 text-amber-600" : "bg-slate-50 text-slate-400"}`}><ClipboardList size={16} strokeWidth={2.5} /></div><div className={`text-xl font-black leading-none mb-1 ${canTraHomNay.length > 0 ? "text-amber-600" : "text-slate-800"}`}>{canTraHomNay.length}</div><div className="text-[8px] font-bold text-slate-400 uppercase tracking-wider text-center">Trả đồ</div></button>
              <div className="w-[1px] h-10 bg-slate-100"></div>
              <button onClick={() => { setTab("tinhTrangKH"); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="flex-1 flex flex-col items-center p-2 rounded-xl hover:bg-slate-50 transition-all active:scale-95 group relative">{quaHan.length > 0 && <span className="absolute top-1 right-3 w-1.5 h-1.5 bg-rose-500 rounded-full animate-ping"></span>}<div className={`w-8 h-8 rounded-full flex items-center justify-center mb-1.5 transition-transform group-hover:scale-110 ${quaHan.length > 0 ? "bg-rose-100 text-rose-600" : "bg-slate-50 text-slate-400"}`}><AlertCircle size={16} strokeWidth={2.5} /></div><div className={`text-xl font-black leading-none mb-1 ${quaHan.length > 0 ? "text-rose-600" : "text-slate-800"}`}>{quaHan.length}</div><div className="text-[8px] font-bold text-slate-400 uppercase tracking-wider text-center">Quá hạn</div></button>
            </div>
          </div>

          <div>
            <h2 className="font-black text-[15px] mb-2 text-slate-800 ml-1 tracking-tight">Tính năng quản lý</h2>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {nutMenu.filter((item) => item.key !== "home").filter((item) => !item.adminOnly || laAdmin).map((item) => {
                  const IconComponent = item.icon;
                  return ( 
                    <button key={item.key} onClick={() => { setTab(item.key as any); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-2.5 flex flex-col items-center justify-center gap-1.5 transition-all hover:shadow-md hover:border-slate-200 active:scale-95 group">
                        <div className={`p-2.5 rounded-xl bg-slate-50 group-hover:${item.bg} ${item.color} transition-colors duration-300`}><IconComponent size={20} strokeWidth={2.5} /></div>
                        <div className="font-bold text-[10px] text-slate-600 text-center leading-tight px-1">{item.label}</div>
                    </button> 
                  );
              })}
            </div>
          </div>
        </div>
      )}

      <div id="noi-dung-tab" className="mt-2">
        {tab === "lich" && (
          <TabLich 
            homNay={homNay} formatTienInput={formatTienInput} hoSoCuaToi={hoSoCuaToi} 
            themThuHuong={themThuHuong} laAdmin={laAdmin} lichLamViec={lichLamViec} 
            danhSachPhatSinh={danhSachPhatSinh} danhSachThuHuong={danhSachThuHuong} danhSachKhachHang={danhSachKhachHang}
            danhSachSanPham={danhSachSanPham} 
            lichChuyenTuHome={lichChuyenTuHome}
            clearLichChuyenTuHome={() => setLichChuyenTuHome(null)}
          />
        )}
        
        {tab === "phatSinh" && (
          <TabPhatSinh 
            formatTienInput={formatTienInput} danhSachPhatSinh={danhSachPhatSinh} laAdmin={laAdmin} 
            hoSoCuaToi={hoSoCuaToi} themThuHuong={themThuHuong} danhDauDaTraDo={danhDauDaTraDo} 
            lichLamViec={lichLamViec} danhSachKhachHang={danhSachKhachHang} danhSachThuHuong={danhSachThuHuong}
          />
        )}

        {tab === "thongKe" && laAdmin && (
          <div className="animate-fade-in">
             <div className="flex bg-slate-200/60 p-1.5 rounded-2xl mb-4 max-w-md mx-auto shadow-sm">
                <button onClick={() => setSubTabThongKe("baoCao")} className={`flex-1 py-2 rounded-xl text-xs font-black transition-all ${subTabThongKe === "baoCao" ? "bg-white text-rose-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>📊 Báo cáo Thu & Nợ</button>
                <button onClick={() => setSubTabThongKe("chiPhi")} className={`flex-1 py-2 rounded-xl text-xs font-black transition-all ${subTabThongKe === "chiPhi" ? "bg-white text-rose-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>💸 Chi phí vận hành</button>
             </div>

             {subTabThongKe === "baoCao" && (
                <TabThongKe homNay={homNay} thangThongKe={thangThongKe} setThangThongKe={setThangThongKe} lichLamViec={lichLamViec} danhSachPhatSinh={danhSachPhatSinh} danhSachTaiKhoan={danhSachTaiKhoan} danhSachChamCong={danhSachChamCong} danhSachThuHuong={danhSachThuHuong} />
             )}

             {subTabThongKe === "chiPhi" && (
                <div className="animate-fade-in">
                  {!isChiPhiUnlocked ? (
                    <div className="flex flex-col items-center justify-center p-6 bg-white rounded-[2rem] shadow-xl border border-slate-100 max-w-sm mx-auto mt-6 relative overflow-hidden">
                      <div className="absolute top-0 left-0 right-0 h-1.5 bg-rose-500"></div>
                      <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mb-5 shadow-inner"><Lock size={32} strokeWidth={2.5}/></div>
                      <h2 className="text-xl font-black text-slate-800 mb-1 tracking-tight">Khu Vực Kế Toán</h2>
                      <p className="text-xs text-slate-500 font-bold mb-5 text-center">Vui lòng nhập PIN Admin.</p>
                      
                      <input 
                        type="password" 
                        maxLength={8}
                        placeholder="Nhập mã PIN..." 
                        value={maPin} 
                        onChange={(e) => setMaPin(e.target.value)} 
                        className="w-full text-center tracking-widest text-xl font-black bg-slate-50 border-2 border-slate-100 p-3.5 rounded-2xl outline-none focus:border-rose-300 focus:ring-4 focus:ring-rose-50 mb-4 transition-all" 
                      />
                      <button 
                        onClick={async () => { 
                          try {
                            const docSnap = await getDoc(doc(db, "system", "config"));
                            const correctPin = docSnap.exists() ? docSnap.data().pinCode : "10012026";
                            if (maPin === correctPin) { setIsChiPhiUnlocked(true); setMaPin(""); } 
                            else { toast.error("Sai mã PIN!"); setMaPin(""); }
                          } catch (error) { toast.error("Lỗi xác thực!"); }
                        }} 
                        className="w-full bg-rose-600 text-white font-black py-3.5 rounded-2xl shadow-lg shadow-rose-200 active:scale-95 transition-all text-sm"
                      >MỞ KHÓA</button>
                    </div>
                  ) : (
                    <TabChiPhi formatTienInput={formatTienInput} />
                  )}
                </div>
             )}
          </div>
        )}

        {tab === "chamCong" && (
          <div className="animate-fade-in">
            <div className="flex overflow-x-auto custom-scrollbar bg-slate-200/60 p-1.5 rounded-2xl mb-4 max-w-lg mx-auto shadow-sm gap-1">
              <button onClick={() => setSubTabNhanSu("chamCong")} className={`flex-1 min-w-[100px] py-2.5 rounded-xl text-xs font-black transition-all ${subTabNhanSu === "chamCong" ? "bg-white text-teal-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>🕒 Chấm công</button>
              <button onClick={() => setSubTabNhanSu("luong")} className={`flex-1 min-w-[100px] py-2.5 rounded-xl text-xs font-black transition-all ${subTabNhanSu === "luong" ? "bg-white text-teal-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>💰 Bảng lương</button>
              {laAdmin && (
                <button onClick={() => setSubTabNhanSu("danhSach")} className={`flex-1 min-w-[100px] py-2.5 rounded-xl text-xs font-black transition-all ${subTabNhanSu === "danhSach" ? "bg-white text-teal-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>👥 Hồ sơ</button>
              )}
            </div>
            
            {subTabNhanSu === "chamCong" && (<TabChamCong homNay={homNay} hoSoCuaToi={hoSoCuaToi} laAdmin={laAdmin} danhSachChamCong={danhSachChamCong} danhSachTaiKhoan={danhSachTaiKhoan} />)}
            {subTabNhanSu === "luong" && (<TabLuong homNay={homNay} uidCuaToi={user?.uid} hoSoCuaToi={hoSoCuaToi} laAdmin={laAdmin} danhSachTaiKhoan={danhSachTaiKhoan} danhSachChamCong={danhSachChamCong} danhSachThuHuong={danhSachThuHuong} themThuHuong={themThuHuong} xoaThuHuong={xoaThuHuong} formatTienInput={formatTienInput} />)}
            {(laAdmin && subTabNhanSu === "danhSach") && (<TabNhanVien danhSachTaiKhoan={danhSachTaiKhoan} laAdmin={laAdmin} formatTienInput={formatTienInput} />)}
          </div>
        )}

        {tab === "tinhTrangKH" && (
          <div className="animate-fade-in">
            {laAdmin && (
              <div className="flex overflow-x-auto custom-scrollbar bg-slate-200/60 p-1.5 rounded-2xl mb-4 max-w-lg mx-auto shadow-sm gap-1">
                <button onClick={() => setSubTabKhoDo("traDo")} className={`flex-1 min-w-[110px] py-2.5 rounded-xl text-xs font-black transition-all ${subTabKhoDo === "traDo" ? "bg-white text-amber-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>👗 Trả đồ</button>
                <button onClick={() => setSubTabKhoDo("goiChup")} className={`flex-1 min-w-[110px] py-2.5 rounded-xl text-xs font-black transition-all ${subTabKhoDo === "goiChup" ? "bg-white text-amber-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>📸 Gói chụp</button>
                <button onClick={() => setSubTabKhoDo("sanPham")} className={`flex-1 min-w-[110px] py-2.5 rounded-xl text-xs font-black transition-all ${subTabKhoDo === "sanPham" ? "bg-white text-amber-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>🖼️ Giá Sản phẩm</button>
              </div>
            )}

            {(!laAdmin || subTabKhoDo === "traDo") && (<TabTinhTrangKH quaHan={quaHan} canTraHomNay={canTraHomNay} dangThue={dangThue} lichSuThue={lichSuThue} formatTienInput={formatTienInput} danhDauDaTraDo={danhDauDaTraDo} />)}

            {(laAdmin && subTabKhoDo === "goiChup") && (
              <div className="bg-white rounded-3xl p-4 sm:p-6 shadow-sm border border-slate-100 max-w-3xl mx-auto animate-fade-in">
                <h2 className="font-black text-xl text-slate-800 mb-6 flex items-center gap-2"><Camera size={24} className="text-amber-500"/> Quản lý Thư viện Gói</h2>
                
                <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 mb-6 shadow-inner">
                  <h3 className="text-sm font-black text-amber-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                    {dangSuaGoi ? "✏️ Cập nhật gói" : "✨ Thêm gói mới"}
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="text-[10px] font-bold text-amber-700 uppercase tracking-widest ml-1 block mb-1">Loại hình chụp (*)</label>
                      <select value={theLoaiGoiMoi} onChange={(e) => setTheLoaiGoiMoi(e.target.value)} className="bg-white border border-transparent p-3 rounded-xl w-full text-slate-900 font-bold outline-none focus:ring-4 focus:ring-amber-200 transition-all shadow-sm">
                        <option value="Chụp ảnh cưới">Chụp ảnh cưới</option>
                        <option value="Chụp phóng sự cưới">Chụp phóng sự cưới</option>
                        <option value="Chụp gia đình">Chụp gia đình</option>
                        <option value="Chụp trẻ em">Chụp trẻ em</option>
                        <option value="Chụp beauty">Chụp beauty</option>
                        <option value="Chụp sự kiện">Chụp sự kiện</option>
                        <option value="Chụp chân dung">Chụp chân dung</option>
                        <option value="Chụp kỷ yếu">Chụp kỷ yếu</option>
                        <option value="Khác">Khác</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[10px] font-bold text-amber-700 uppercase tracking-widest ml-1 block mb-1">Tên gói (*)</label>
                      <input type="text" value={tenGoiMoi} onChange={(e) => setTenGoiMoi(e.target.value)} placeholder="Nhập tên gói..." className="bg-white border border-transparent p-3 rounded-xl w-full text-slate-900 font-bold outline-none focus:ring-4 focus:ring-amber-200 transition-all shadow-sm" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[10px] font-bold text-amber-700 uppercase tracking-widest ml-1 block mb-1">Chi tiết sản phẩm</label>
                      <textarea value={chiTietGoiMoi} onChange={(e) => setChiTietGoiMoi(e.target.value)} placeholder="Các sản phẩm khách nhận được..." className="bg-white border border-transparent p-3 rounded-xl w-full text-slate-700 font-medium outline-none focus:ring-4 focus:ring-amber-200 transition-all shadow-sm" rows={2}></textarea>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[10px] font-bold text-amber-700 uppercase tracking-widest ml-1 block mb-1">Giá tiền mặc định (*)</label>
                      <div className="relative">
                        <input type="text" value={giaGoiMoi} onChange={(e) => setGiaGoiMoi(formatTienInput(e.target.value))} placeholder="0" className="bg-white border border-transparent p-3 rounded-xl w-full text-amber-700 font-black outline-none focus:ring-4 focus:ring-amber-200 transition-all shadow-sm pr-8 text-lg" />
                        <span className="absolute right-4 top-3.5 text-slate-400 font-bold">đ</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    {dangSuaGoi && (
                      <button onClick={() => { setDangSuaGoi(null); setTenGoiMoi(""); setChiTietGoiMoi(""); setGiaGoiMoi(""); setTheLoaiGoiMoi("Chụp ảnh cưới"); }} className="px-5 py-3 bg-white text-slate-500 text-sm font-bold rounded-xl active:scale-95 transition-all shadow-sm">Hủy</button>
                    )}
                    <button onClick={luuGoiDichVu} className="flex-1 bg-amber-500 text-white text-sm font-black py-3 rounded-xl shadow-lg shadow-amber-200 hover:bg-amber-600 active:scale-95 transition-all">
                      {dangSuaGoi ? "CẬP NHẬT GÓI" : "LƯU VÀO THƯ VIỆN"}
                    </button>
                  </div>
                </div>

                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-4 ml-1">Kho Gói Chụp ({danhSachGoiDichVu.length})</h3>
                <div>
                  {danhSachGoiDichVu.length === 0 ? (
                    <div className="text-center py-8 border border-dashed border-slate-200 rounded-2xl text-slate-400 font-bold text-sm bg-slate-50">Chưa có gói nào được lưu.</div>
                  ) : (
                    Object.entries(goiDichVuĐaNhom).map(([loai, gois]) => (
                      <div key={loai} className="mb-6">
                        <div className="flex items-center gap-2 mb-3">
                           <div className="px-2.5 py-1 bg-slate-800 text-white text-[10px] font-black uppercase rounded-lg shadow-sm">{loai}</div>
                           <div className="h-px bg-slate-200 flex-1"></div>
                        </div>
                        <div className="grid gap-2">
                          {gois.map((goi: any) => (
                            <div key={goi.id} className="bg-white border border-slate-100 p-3.5 rounded-2xl shadow-sm hover:shadow-md transition-all group">
                              <div className="flex justify-between items-start mb-1.5">
                                <div className="font-black text-slate-900 text-sm">{goi.tenGoi}</div>
                                <div className="font-black text-amber-600 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-lg text-xs">{formatTienInput(String(goi.giaTien))}đ</div>
                              </div>
                              {goi.chiTiet && <div className="text-[11px] text-slate-600 font-medium whitespace-pre-line mb-2 bg-slate-50 p-2 rounded-xl leading-relaxed">{goi.chiTiet}</div>}
                              <div className="flex justify-end gap-1.5 border-t border-slate-100 pt-2.5">
                                <button onClick={() => { setDangSuaGoi(goi.id!); setTenGoiMoi(goi.tenGoi); setTheLoaiGoiMoi((goi as any).theLoai || "Chụp ảnh cưới"); setChiTietGoiMoi(goi.chiTiet || ""); setGiaGoiMoi(formatTienInput(String(goi.giaTien))); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="text-[10px] font-bold bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-1.5 rounded-lg active:scale-95 transition-all">✏️ Sửa</button>
                                <button onClick={() => xoaGoiDichVu(goi.id!)} className="text-[10px] font-bold bg-rose-50 text-rose-600 hover:bg-rose-100 px-3 py-1.5 rounded-lg active:scale-95 transition-all">🗑 Xóa</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {(laAdmin && subTabKhoDo === "sanPham") && (
              <div className="bg-white rounded-3xl p-4 sm:p-6 shadow-sm border border-slate-100 max-w-3xl mx-auto animate-fade-in">
                <h2 className="font-black text-xl text-slate-800 mb-5 flex items-center gap-2"><Tag size={24} className="text-blue-500"/> Quản lý Bảng Giá Sản Phẩm Lẻ</h2>
                <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 mb-6 shadow-inner">
                  <h3 className="text-sm font-black text-blue-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                    {dangSuaSanPham ? "✏️ Cập nhật giá" : "✨ Thêm sản phẩm (Khung/Ảnh)"}
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="text-[10px] font-bold text-blue-700 uppercase tracking-widest ml-1 block mb-1">Tên sản phẩm / Kích cỡ (*)</label>
                      <input type="text" value={tenSanPhamMoi} onChange={(e) => setTenSanPhamMoi(e.target.value)} placeholder="VD: Khung pha lê 60x90..." className="bg-white border border-transparent p-3 rounded-xl w-full text-slate-900 font-bold outline-none focus:ring-4 focus:ring-blue-200 transition-all shadow-sm" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[10px] font-bold text-blue-700 uppercase tracking-widest ml-1 block mb-1">Giá tiền quy định (*)</label>
                      <div className="relative">
                        <input type="text" value={giaSanPhamMoi} onChange={(e) => setGiaSanPhamMoi(formatTienInput(e.target.value))} placeholder="0" className="bg-white border border-transparent p-3 rounded-xl w-full text-blue-700 font-black outline-none focus:ring-4 focus:ring-blue-200 transition-all shadow-sm pr-8 text-lg" />
                        <span className="absolute right-4 top-3.5 text-slate-400 font-bold">đ</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    {dangSuaSanPham && (
                      <button onClick={() => { setDangSuaSanPham(null); setTenSanPhamMoi(""); setGiaSanPhamMoi(""); }} className="px-5 py-3 bg-white text-slate-500 text-sm font-bold rounded-xl active:scale-95 transition-all shadow-sm">Hủy</button>
                    )}
                    <button onClick={luuSanPhamPhu} className="flex-1 bg-blue-500 text-white text-sm font-black py-3 rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-600 active:scale-95 transition-all">
                      {dangSuaSanPham ? "CẬP NHẬT GIÁ" : "THÊM VÀO BẢNG GIÁ"}
                    </button>
                  </div>
                </div>

                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-3 ml-1">Danh mục sản phẩm ({danhSachSanPham.length})</h3>
                <div className="grid gap-2">
                  {danhSachSanPham.length === 0 ? (
                    <div className="text-center py-8 border border-dashed border-slate-200 rounded-2xl text-slate-400 font-bold text-sm bg-slate-50">Chưa có giá sản phẩm nào được lưu.</div>
                  ) : (
                    danhSachSanPham.map(sp => (
                      <div key={sp.id} className="bg-white border border-slate-100 p-3.5 rounded-2xl shadow-sm hover:shadow-md transition-all flex items-center justify-between">
                         <div>
                            <div className="font-black text-slate-900 text-sm">{sp.tenSanPham}</div>
                            <div className="font-black text-blue-600 mt-0.5 text-xs">{formatTienInput(String(sp.giaTien))}đ</div>
                         </div>
                         <div className="flex gap-1.5 shrink-0">
                            <button onClick={() => { setDangSuaSanPham(sp.id); setTenSanPhamMoi(sp.tenSanPham); setGiaSanPhamMoi(formatTienInput(String(sp.giaTien))); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="w-8 h-8 flex items-center justify-center bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-all text-xs">✏️</button>
                            <button onClick={() => xoaSanPhamPhu(sp.id)} className="w-8 h-8 flex items-center justify-center bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-100 transition-all text-xs">🗑</button>
                         </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
        
        {tab === "khachHang" && laAdmin && (
          <TabKhachHang danhSachKhachHang={danhSachKhachHang} lichLamViec={lichLamViec} danhSachPhatSinh={danhSachPhatSinh} laAdmin={laAdmin} formatTienInput={formatTienInput} />
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-slate-200/50 flex justify-around items-end pt-1.5 pb-5 md:pb-3 shadow-[0_-20px_40px_-15px_rgba(0,0,0,0.05)] z-40">
        {[
          { key: "home", icon: Home, label: "Trang chủ" }, 
          { key: "lich", icon: CalendarDays, label: "Lịch chụp" },
          { key: "phatSinh", icon: Wallet, label: "Phát sinh" }, 
          { key: "chamCong", icon: Users, label: "Quản lý" },
        ].map((nav) => {
          const IconComponent = nav.icon;
          const isActive = tab === nav.key || (nav.key === "chamCong" && (tab === "chamCong" || tab === "thongKe" || tab === "tinhTrangKH" || tab === "khachHang" || tab === "chiPhi"));
          return (
            <button 
              key={nav.key} 
              onClick={() => { 
                setTab(nav.key as any); 
                if (nav.key === "chamCong" && tab !== "chamCong") {
                    setSubTabNhanSu("chamCong");
                }
                window.scrollTo({ top: 0, behavior: "smooth" }); 
              }} 
              className="flex flex-col items-center p-2 w-1/4 relative group transition-all duration-300"
            >
              {isActive && <span className="absolute -top-2 w-1.5 h-1.5 bg-blue-600 rounded-full animate-fade-in shadow-sm shadow-blue-300"></span>}
              <div className={`transition-all duration-300 ${isActive ? "-translate-y-1" : "group-hover:-translate-y-0.5"}`}><IconComponent size={22} strokeWidth={isActive ? 2.5 : 2} className={isActive ? "text-blue-600" : "text-slate-400 group-hover:text-slate-600"} /></div>
              <span className={`text-[9px] mt-1 transition-all duration-300 uppercase tracking-wide ${isActive ? "font-black text-blue-600" : "font-bold text-slate-400 group-hover:text-slate-600"}`}>{nav.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  );
}