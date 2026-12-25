import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Barcode,
  BookmarkPlus,
  Calculator,
  CheckCircle2,
  Copy,
  Edit3,
  FileText,
  Minus,
  Phone,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Save,
  Scale,
  Tag,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  PRINT_PAPER_SIZES,
  SERVICE_CATEGORIES,
  VIETQR_BANKS,
  calcDryWeightPrice,
  formatDots,
  formatMoneyInputValue,
  formatVND,
  getCustomerTier,
  getVietQRUrl,
  parseMoney,
  printReceiptWindow,
} from '../data/store';

export default function PosTab({
  settings,
  services,
  supplies = [],
  customers = [],
  staff = [],
  promos = [],
  activeStaff = null,
  onSaveService,
  onDeleteService,
  onCompleteTransfer,
  onCopy,
  onRequestConfirm,
}) {
  const [posMode, setPosMode] = useState('menu'); // 'menu' | 'prescription'
  const [orderSlots, setOrderSlots] = useState([
    { id: 1, label: 'Đơn 1', cart: [], customerName: '', customerPhone: '', discountInput: '', sellerId: '' },
  ]);
  const [activeSlotId, setActiveSlotId] = useState(1);
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [sellerId, setSellerId] = useState(() => activeStaff?.id || 'owner');
  const [barcodeQuery, setBarcodeQuery] = useState('');
  const [discountInput, setDiscountInput] = useState('');
  const [priceTier, setPriceTier] = useState('retail'); // 'retail' | 'wholesale'
  const [vatRate, setVatRate] = useState(() => Number(settings?.defaultTaxPct) || 0);
  const [draftOrders, setDraftOrders] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hvd_pos_drafts') || '[]');
    } catch {
      return [];
    }
  });
  const [showDraftsModal, setShowDraftsModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [showDirectModal, setShowDirectModal] = useState(false);
  const [showReceiptPreview, setShowReceiptPreview] = useState(false);
  const [directAmt, setDirectAmt] = useState('');
  const [directRef, setDirectRef] = useState('');
  const [directPayMethod, setDirectPayMethod] = useState('Chuyển khoản');
  const [deliveryMode, setDeliveryMode] = useState('pickup'); // 'pickup' | 'carrier'
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [shippingCarrier, setShippingCarrier] = useState('GHTK');
  const [customItemOpen, setCustomItemOpen] = useState(false);
  const [customItemName, setCustomItemName] = useState('');
  const [customItemPrice, setCustomItemPrice] = useState('');
  const [qrRef, setQrRef] = useState('');

  // Add/Edit service modal
  const [editingService, setEditingService] = useState(null);
  const [srvForm, setSrvForm] = useState({
    name: '',
    sku: '',
    barcode: '',
    duration: '1 phần',
    price: '',
    compareAtPrice: '',
    wholesalePrice: '',
    importPrice: '',
    storageLocation: '',
    dryWeight: '',
    variantsText: '',
    category: SERVICE_CATEGORIES[0],
    ingredients: [],
  });

  // Prescription (Kê đơn & Tính giá theo trọng lượng khô) state
  const [rxName, setRxName] = useState('');
  const [rxThangCount, setRxThangCount] = useState(1);
  const [rxPricingMode, setRxPricingMode] = useState('herb'); // 'herb' | 'markup' | 'flat_gram'
  const [rxMarkupPct, setRxMarkupPct] = useState(60);
  const [rxFlatPerGram, setRxFlatPerGram] = useState('1.000');
  const [rxPrepFeePerThang, setRxPrepFeePerThang] = useState('');
  const [selectedSupplyId, setSelectedSupplyId] = useState('');
  const [rxItems, setRxItems] = useState([]);

  const addToCart = (srv) => {
    const unitPrice = priceTier === 'wholesale' && Number(srv.wholesalePrice) > 0 ? Number(srv.wholesalePrice) : Number(srv.price) || 0;
    setCart((prev) => {
      const existing = prev.find((item) => item.id === srv.id);
      if (existing) {
        return prev.map((item) =>
          item.id === srv.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { ...srv, retailPrice: Number(srv.price) || 0, price: unitPrice, qty: 1 }];
    });
  };

  const handleChangePriceTier = (nextTier) => {
    setPriceTier(nextTier);
    setCart((prev) =>
      prev.map((item) => {
        const retail = Number(item.retailPrice ?? item.price) || 0;
        const wholesale = Number(item.wholesalePrice) || retail;
        return { ...item, price: nextTier === 'wholesale' && wholesale > 0 ? wholesale : retail };
      })
    );
  };

  const saveCurrentAsDraft = () => {
    if (cart.length === 0) return;
    const draft = {
      id: `draft_${Date.now()}`,
      customerName: customerName.trim() || 'Khách nháp',
      customerPhone: customerPhone.trim(),
      cart,
      discountInput,
      total: finalTotal,
      createdAt: new Date().toISOString(),
    };
    const next = [draft, ...draftOrders].slice(0, 20);
    setDraftOrders(next);
    try { localStorage.setItem('hvd_pos_drafts', JSON.stringify(next)); } catch { /* ignore */ }
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setDiscountInput('');
  };

  const loadDraftIntoCart = (draft) => {
    setCart(draft.cart || []);
    setCustomerName(draft.customerName === 'Khách nháp' ? '' : (draft.customerName || ''));
    setCustomerPhone(draft.customerPhone || '');
    setDiscountInput(draft.discountInput || '');
    const next = draftOrders.filter((d) => d.id !== draft.id);
    setDraftOrders(next);
    try { localStorage.setItem('hvd_pos_drafts', JSON.stringify(next)); } catch { /* ignore */ }
    setShowDraftsModal(false);
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );

  const discountNum = parseMoney(discountInput);
  const afterDiscount = Math.max(0, subtotal - discountNum);
  const vatAmount = Math.round(afterDiscount * (Math.max(0, Number(vatRate) || 0) / 100));
  const finalTotal = Math.max(0, afterDiscount + vatAmount);

  const serviceSummary = cart
    .map((c) => (c.qty > 1 ? `${c.qty}x ${c.name}` : c.name))
    .join(', ');

  const transferNote = useMemo(() => {
    const cleanShop = String(settings?.shopName || 'THANH TOAN').toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 18).trim() || 'THANH TOAN';
    const cleanCustomer = customerName.trim().toUpperCase().replace(/[^A-Z0-9 ]/g, '');
    return cleanCustomer ? `${cleanShop} ${cleanCustomer}` : cleanShop;
  }, [customerName, settings?.shopName]);

  // Prescription calculations
  const addSupplyToRx = (supplyId) => {
    const sup = supplies.find((s) => s.id === supplyId);
    if (!sup) return;
    setRxItems((prev) => {
      const existing = prev.find((i) => i.supplyId === sup.id);
      if (existing) {
        return prev.map((i) =>
          i.supplyId === sup.id ? { ...i, gramsPerThang: (Number(i.gramsPerThang) || 0) + 10 } : i
        );
      }
      return [
        ...prev,
        {
          rowId: `rx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          supplyId: sup.id,
          name: sup.name,
          gramsPerThang: 12,
          importPricePerKg: Number(sup.importPricePerKg) || 0,
          sellPricePerKg: Number(sup.sellPricePerKg) || 0,
        },
      ];
    });
    setSelectedSupplyId('');
  };

  const addCustomHerbToRx = () => {
    setRxItems((prev) => [
      ...prev,
      {
        rowId: `rx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        supplyId: '',
        name: '',
        gramsPerThang: 10,
        importPricePerKg: 0,
        sellPricePerKg: 0,
      },
    ]);
  };

  const updateRxItem = (rowId, patch) => {
    setRxItems((prev) => prev.map((i) => (i.rowId === rowId ? { ...i, ...patch } : i)));
  };

  const removeRxItem = (rowId) => {
    setRxItems((prev) => prev.filter((i) => i.rowId !== rowId));
  };

  const rxSummary = useMemo(() => {
    const thang = Math.max(1, Number(rxThangCount) || 1);
    const gramsPerThang = rxItems.reduce((s, i) => s + (Number(i.gramsPerThang) || 0), 0);
    const totalGrams = gramsPerThang * thang;

    const importPerThang = rxItems.reduce(
      (s, i) => s + calcDryWeightPrice(i.gramsPerThang, i.importPricePerKg),
      0
    );
    const totalImport = importPerThang * thang;

    const prepFeePerThang = parseMoney(rxPrepFeePerThang);
    let herbSellPerThang = 0;

    if (rxPricingMode === 'herb') {
      herbSellPerThang = rxItems.reduce((s, i) => {
        const sellKg = Number(i.sellPricePerKg) || 0;
        const fallbackKg = sellKg > 0 ? sellKg : Math.round((Number(i.importPricePerKg) || 0) * (1 + (Number(rxMarkupPct) || 0) / 100));
        return s + calcDryWeightPrice(i.gramsPerThang, fallbackKg);
      }, 0);
    } else if (rxPricingMode === 'markup') {
      herbSellPerThang = Math.round(importPerThang * (1 + (Number(rxMarkupPct) || 0) / 100));
    } else {
      const flatPerG = parseMoney(rxFlatPerGram);
      herbSellPerThang = Math.round(gramsPerThang * flatPerG);
    }

    const sellPerThang = herbSellPerThang + prepFeePerThang;
    const totalSell = sellPerThang * thang;
    const profit = totalSell - totalImport;

    return {
      thang,
      gramsPerThang,
      totalGrams,
      importPerThang,
      totalImport,
      sellPerThang,
      totalSell,
      profit,
    };
  }, [rxItems, rxThangCount, rxPricingMode, rxMarkupPct, rxFlatPerGram, rxPrepFeePerThang]);

  const addPrescriptionToCart = () => {
    if (rxItems.length === 0 || rxSummary.totalSell <= 0) return;
    const title = rxName.trim() || 'Đơn hàng theo định lượng';
    const herbList = rxItems
      .filter((i) => i.name.trim())
      .map((i) => `${i.name.trim()} ${i.gramsPerThang}g`)
      .join(', ');
    const itemName = `${title} (${rxSummary.thang} phần • ${formatDots(rxSummary.totalGrams)}g)${herbList ? ` [${herbList}]` : ''}`;

    setCart((prev) => [
      ...prev,
      {
        id: `rx-cart-${Date.now()}`,
        name: itemName.slice(0, 140),
        price: rxSummary.sellPerThang,
        qty: rxSummary.thang,
      },
    ]);
  };

  const savePrescriptionAsTemplate = async () => {
    if (!rxName.trim() || rxSummary.sellPerThang <= 0) return;
    await onSaveService(null, {
      name: `${rxName.trim()} (1 phần)`,
      duration: `${formatDots(rxSummary.gramsPerThang)}g khô`,
      price: rxSummary.sellPerThang,
      importPrice: rxSummary.importPerThang,
      dryWeight: rxSummary.gramsPerThang,
      category: 'Combo / Định lượng',
      ingredients: rxItems
        .filter((i) => i.name.trim())
        .map((i) => ({
          name: i.name.trim(),
          grams: Number(i.gramsPerThang) || 0,
          importPricePerKg: Number(i.importPricePerKg) || 0,
          sellPricePerKg: Number(i.sellPricePerKg) || 0,
        })),
    });
    setPosMode('menu');
  };

  const qrUrl = getVietQRUrl({
    bankId: settings.bankId,
    accountNumber: settings.accountNumber,
    accountName: settings.accountName,
    amount: finalTotal,
    addInfo: transferNote,
  });

  const bankInfo = VIETQR_BANKS.find((b) => b.id === settings.bankId);

  const openDirectConfirm = () => {
    if (cart.length === 0 || finalTotal <= 0) return;
    setDirectAmt(formatDots(finalTotal));
    setDirectRef('');
    setDirectPayMethod('Chuyển khoản');
    setDeliveryMode('pickup');
    setDeliveryAddress(matchedCustomer?.address || '');
    setShippingCarrier('GHTK');
    setShowDirectModal(true);
  };

  const matchedCustomer = useMemo(() => {
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (cleanPhone.length < 8) return null;
    return customers.find((c) => (c.phone || '').replace(/\D/g, '') === cleanPhone) || null;
  }, [customers, customerPhone]);

  const matchedTier = useMemo(
    () => (matchedCustomer ? getCustomerTier(matchedCustomer.totalSpent) : null),
    [matchedCustomer]
  );

  const buildDeductItems = () => {
    const map = {};
    for (const item of cart) {
      if (Array.isArray(item.ingredients) && item.ingredients.length > 0) {
        const multiplier = Number(item.qty) || 1;
        for (const ing of item.ingredients) {
          const grams = (Number(ing.grams) || 0) * multiplier;
          if (ing.name && grams > 0) {
            map[ing.name] = (map[ing.name] || 0) + grams;
          }
        }
      }
    }
    return Object.entries(map).map(([name, grams]) => ({ name, grams }));
  };

  const handleBarcodeSubmit = (e) => {
    e.preventDefault();
    const q = barcodeQuery.trim().toLowerCase();
    if (!q) return;
    const foundSrv = services.find(
      (s) => (s.barcode && s.barcode.toLowerCase() === q) || s.name.toLowerCase().includes(q)
    );
    if (foundSrv) {
      addToCart(foundSrv);
      setBarcodeQuery('');
      return;
    }
    const foundSup = supplies.find((s) => s.barcode && s.barcode.toLowerCase() === q);
    if (foundSup) {
      const pricePer100g = Math.round((Number(foundSup.sellPricePerKg) || 0) / 10);
      addToCart({
        id: `sup-${foundSup.id}`,
        name: `${foundSup.name} (100g)`,
        price: pricePer100g > 0 ? pricePer100g : 20000,
        duration: '1 phần',
        ingredients: [{ name: foundSup.name, grams: 100 }],
      });
      setBarcodeQuery('');
    }
  };

  const sellerOptions = useMemo(() => {
    const checked = staff.filter((s) => s.checkedIn);
    const list = checked.length > 0 ? checked : staff;
    return activeStaff
      ? list
      : [{ id: 'owner', name: 'Chủ cửa hàng' }, ...list];
  }, [staff, activeStaff]);

  const selectedSeller = useMemo(() => {
    const found = sellerOptions.find((s) => s.id === sellerId);
    if (found) return found;
    if (activeStaff) return { id: activeStaff.id, name: activeStaff.name };
    return sellerOptions[0] || { id: 'owner', name: 'Chủ cửa hàng' };
  }, [sellerOptions, sellerId, activeStaff]);

  const switchOrderSlot = (nextId) => {
    setOrderSlots((prev) =>
      prev.map((slot) =>
        slot.id === activeSlotId
          ? { ...slot, cart, customerName, customerPhone, discountInput, sellerId }
          : slot
      )
    );
    const target = orderSlots.find((s) => s.id === nextId);
    if (target) {
      setCart(target.cart || []);
      setCustomerName(target.customerName || '');
      setCustomerPhone(target.customerPhone || '');
      setDiscountInput(target.discountInput || '');
      setSellerId(target.sellerId || activeStaff?.id || 'owner');
      setActiveSlotId(nextId);
    }
  };

  const addOrderSlot = () => {
    if (orderSlots.length >= 4) return;
    const nextId = Math.max(...orderSlots.map((s) => s.id)) + 1;
    const updated = orderSlots.map((slot) =>
      slot.id === activeSlotId
        ? { ...slot, cart, customerName, customerPhone, discountInput, sellerId }
        : slot
    );
    setOrderSlots([
      ...updated,
      { id: nextId, label: `Đơn ${nextId}`, cart: [], customerName: '', customerPhone: '', discountInput: '', sellerId: activeStaff?.id || 'owner' },
    ]);
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setDiscountInput('');
    setActiveSlotId(nextId);
  };

  const submitDirectConfirm = async (e) => {
    e.preventDefault();
    const rawPaid = parseMoney(directAmt);
    const paidAmt = rawPaid >= 0 && directAmt.trim() !== '' ? rawPaid : finalTotal;
    const isCod = directPayMethod === 'Thu hộ (COD)';
    const actualCollected = isCod ? 0 : paidAmt;
    const debtRemainder = isCod ? 0 : Math.max(0, finalTotal - paidAmt);
    const ok = await onCompleteTransfer({
      amount: actualCollected > 0 ? actualCollected : finalTotal,
      fullOrderTotal: finalTotal,
      debtRemainder,
      paymentMethod: directPayMethod,
      createShipment: deliveryMode === 'carrier' || isCod,
      deliveryAddress: deliveryAddress.trim(),
      shippingCarrier,
      customerName: customerName.trim() || matchedCustomer?.name || 'Khách tại quầy',
      customerPhone: customerPhone.trim(),
      serviceName: serviceSummary,
      transferContent: transferNote,
      bankRef: directRef.trim() || `ORD${Math.floor(10000000 + Math.random() * 90000000)}`,
      source: isCod ? 'pos_cod' : 'manual',
      staffId: selectedSeller.id,
      staffName: selectedSeller.name,
      deductItems: buildDeductItems(),
    });
    if (ok !== false) {
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setDiscountInput('');
      setShowDirectModal(false);
    }
  };

  const finalizeQRPayment = async () => {
    const ok = await onCompleteTransfer({
      amount: finalTotal,
      customerName: customerName.trim() || matchedCustomer?.name || 'Khách chuyển khoản',
      customerPhone: customerPhone.trim(),
      serviceName: serviceSummary,
      transferContent: transferNote,
      bankRef: qrRef.trim() || `FT${Math.floor(1000000000 + Math.random() * 9000000000)}`,
      source: 'manual',
      staffId: selectedSeller.id,
      staffName: selectedSeller.name,
      deductItems: buildDeductItems(),
    });
    if (ok !== false) {
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setDiscountInput('');
      setQrRef('');
      setShowQRModal(false);
    }
  };

  const openAddService = () => {
    setEditingService('new');
    setSrvForm({
      name: '',
      sku: '',
      barcode: '',
      duration: '1 phần',
      price: '',
      compareAtPrice: '',
      wholesalePrice: '',
      importPrice: '',
      storageLocation: '',
      dryWeight: '',
      variantsText: '',
      category: SERVICE_CATEGORIES[0],
      ingredients: [],
    });
  };

  const openEditService = (e, srv) => {
    e.stopPropagation();
    setEditingService(srv.id);
    setSrvForm({
      name: srv.name,
      sku: srv.sku || '',
      barcode: srv.barcode || '',
      duration: srv.duration || '1 phần',
      price: formatDots(srv.price),
      compareAtPrice: srv.compareAtPrice ? formatDots(srv.compareAtPrice) : '',
      wholesalePrice: srv.wholesalePrice ? formatDots(srv.wholesalePrice) : '',
      importPrice: srv.importPrice ? formatDots(srv.importPrice) : '',
      storageLocation: srv.storageLocation || '',
      dryWeight: srv.dryWeight ? String(srv.dryWeight) : '',
      variantsText: Array.isArray(srv.variants) ? srv.variants.join(', ') : '',
      category: srv.category || SERVICE_CATEGORIES[0],
      ingredients: Array.isArray(srv.ingredients) ? srv.ingredients.map((i) => ({ ...i })) : [],
    });
  };

  const recalcSrvFromIngredients = (nextIngredients, prevForm) => {
    if (!nextIngredients || nextIngredients.length === 0) {
      return { ...prevForm, ingredients: [] };
    }
    const totalGrams = nextIngredients.reduce((s, i) => s + (Number(i.grams) || 0), 0);
    const totalImport = nextIngredients.reduce(
      (s, i) => s + calcDryWeightPrice(i.grams, i.importPricePerKg),
      0
    );
    const totalSell = nextIngredients.reduce(
      (s, i) => s + calcDryWeightPrice(i.grams, i.sellPricePerKg),
      0
    );
    return {
      ...prevForm,
      ingredients: nextIngredients,
      dryWeight: String(totalGrams),
      duration: `${formatDots(totalGrams)}g khô`,
      importPrice: totalImport > 0 ? formatDots(totalImport) : prevForm.importPrice,
      price: totalSell > 0 ? formatDots(totalSell) : prevForm.price,
    };
  };

  const addSupplyToSrv = (supplyId) => {
    const sup = supplies.find((s) => s.id === supplyId);
    if (!sup) return;
    setSrvForm((prev) => {
      const next = [
        ...(prev.ingredients || []),
        {
          name: sup.name,
          grams: 15,
          importPricePerKg: Number(sup.importPricePerKg) || 0,
          sellPricePerKg: Number(sup.sellPricePerKg) || 0,
        },
      ];
      return recalcSrvFromIngredients(next, prev);
    });
  };

  const addCustomHerbToSrv = () => {
    setSrvForm((prev) => ({
      ...prev,
      ingredients: [
        ...(prev.ingredients || []),
        { name: '', grams: 10, importPricePerKg: 0, sellPricePerKg: 0 },
      ],
    }));
  };

  const updateSrvIngredient = (idx, patch) => {
    setSrvForm((prev) => {
      const next = prev.ingredients.map((item, i) => (i === idx ? { ...item, ...patch } : item));
      return recalcSrvFromIngredients(next, prev);
    });
  };

  const removeSrvIngredient = (idx) => {
    setSrvForm((prev) => {
      const next = prev.ingredients.filter((_, i) => i !== idx);
      return recalcSrvFromIngredients(next, prev);
    });
  };

  const loadSrvIntoCalculator = () => {
    setRxName(srvForm.name.replace(/\s*\(1 thang\)\s*$/i, '').trim());
    setRxThangCount(1);
    setRxItems(
      (srvForm.ingredients || []).map((i, idx) => ({
        rowId: `rx_${Date.now()}_${idx}`,
        supplyId: '',
        name: i.name || '',
        gramsPerThang: Number(i.grams) || 0,
        importPricePerKg: Number(i.importPricePerKg) || 0,
        sellPricePerKg: Number(i.sellPricePerKg) || 0,
      }))
    );
    setEditingService(null);
    setPosMode('prescription');
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    const price = parseMoney(srvForm.price);
    if (!srvForm.name.trim() || !price) return;
    const cleanIngredients = (srvForm.ingredients || [])
      .filter((i) => i.name.trim())
      .map((i) => ({
        name: i.name.trim(),
        grams: Number(i.grams) || 0,
        importPricePerKg: Number(i.importPricePerKg) || 0,
        sellPricePerKg: Number(i.sellPricePerKg) || 0,
      }));
    const cleanVariants = String(srvForm.variantsText || '')
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    await onSaveService(
      editingService === 'new' ? null : editingService,
      {
        name: srvForm.name.trim(),
        sku: srvForm.sku.trim(),
        barcode: srvForm.barcode.trim(),
        duration: srvForm.duration.trim() || '1 phần',
        price,
        compareAtPrice: parseMoney(srvForm.compareAtPrice),
        wholesalePrice: parseMoney(srvForm.wholesalePrice),
        importPrice: parseMoney(srvForm.importPrice),
        storageLocation: srvForm.storageLocation.trim(),
        dryWeight: Number(srvForm.dryWeight) || 0,
        variants: cleanVariants,
        category: srvForm.category,
        ...(cleanIngredients.length > 0 ? { ingredients: cleanIngredients } : {}),
      }
    );
    setEditingService(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Bán hàng &amp; Tạo đơn (POS)</h2>
          <p className="page-subtitle">Chọn sản phẩm mẫu hoặc tính giá combo / sản phẩm theo định lượng</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={openAddService}>
          <Plus size={16} /> Thêm sản phẩm / DV
        </button>
      </div>

      <div className="chip-row" style={{ marginBottom: 16 }}>
        <button
          className={`chip ${posMode === 'menu' ? 'active' : ''}`}
          onClick={() => setPosMode('menu')}
        >
          Sản phẩm &amp; Dịch vụ ({services.length})
        </button>
        <button
          className={`chip ${posMode === 'prescription' ? 'active' : ''}`}
          onClick={() => setPosMode('prescription')}
        >
          <Calculator size={14} style={{ marginRight: 4, verticalAlign: -2 }} />
          Tính giá theo định lượng / Combo
        </button>
      </div>

      <div className="two-col-grid">
        {posMode === 'menu' ? (
          /* Service / Remedy Menu */
          <div className="services-grid">
            {services.map((srv) => {
              const inCart = cart.find((c) => c.id === srv.id);
              return (
                <div
                  key={srv.id}
                  className="card"
                  onClick={() => addToCart(srv)}
                  style={{
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 10,
                    borderColor: inCart ? 'var(--brand-primary)' : 'var(--border-hairline)',
                    background: inCart ? 'var(--brand-primary-soft)' : 'var(--bg-surface)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span className="badge badge-neutral">{srv.category}</span>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{srv.duration}</span>
                    </div>
                    <h4 style={{ margin: '8px 0 0', fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
                      {srv.name}
                    </h4>
                    {Array.isArray(srv.ingredients) && srv.ingredients.length > 0 && (
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.4 }}>
                        {srv.ingredients.map((i) => `${i.name.replace(/\s*\(.*?\)\s*/g, '')} ${i.grams}g`).join(' • ')}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span className="tabular-nums" style={{ fontWeight: 700, fontSize: 16, color: 'var(--brand-primary)' }}>
                      {formatVND(srv.price)}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {inCart && <span className="badge badge-success">({inCart.qty})</span>}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '4px 8px', fontSize: 12 }}
                        onClick={(e) => openEditService(e, srv)}
                      >
                        <Edit3 size={12} /> Sửa
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Prescription Dry-Weight Calculator */
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Scale size={18} color="var(--brand-primary)" /> Tính giá sản phẩm theo trọng lượng khô
              </h3>
              <span className="badge badge-neutral">Đơn vị: gram (g) khô</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Tên sản phẩm / Combo</label>
                <input
                  className="form-input"
                  placeholder="VD: Combo Chăm sóc / Sản phẩm A"
                  value={rxName}
                  onChange={(e) => setRxName(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Số lượng / Phần</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '8px 10px' }}
                    onClick={() => setRxThangCount((c) => Math.max(1, c - 1))}
                  >
                    <Minus size={14} />
                  </button>
                  <input
                    type="number"
                    min="1"
                    className="form-input tabular-nums"
                    style={{ textAlign: 'center', fontWeight: 700 }}
                    value={rxThangCount}
                    onChange={(e) => setRxThangCount(Math.max(1, Number(e.target.value) || 1))}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '8px 10px' }}
                    onClick={() => setRxThangCount((c) => c + 1)}
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* Add herb from inventory or custom */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                className="form-select"
                style={{ flex: 1, minWidth: 200 }}
                value={selectedSupplyId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedSupplyId(id);
                  if (id) addSupplyToRx(id);
                }}
              >
                <option value="">+ Chọn mặt hàng từ kho...</option>
                {supplies.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — Nhập: {s.importPricePerKg ? `${formatDots(Math.round(s.importPricePerKg / 1000))}₫/g` : '0₫'} | Bán: {s.sellPricePerKg ? `${formatDots(Math.round(s.sellPricePerKg / 1000))}₫/g` : '—'}
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addCustomHerbToRx}>
                <Plus size={14} /> Mặt hàng ngoài
              </button>
            </div>

            {/* Herb list */}
            {rxItems.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13.5, background: 'var(--bg-canvas)', borderRadius: 'var(--radius-md)' }}>
                Chọn mặt hàng từ kho hoặc bấm &ldquo;Mặt hàng ngoài&rdquo; để bắt đầu tính trọng lượng khô
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {rxItems.map((item) => {
                  const itemImport = calcDryWeightPrice(item.gramsPerThang, item.importPricePerKg);
                  const sellKg = Number(item.sellPricePerKg) || 0;
                  const effectiveSellKg = sellKg > 0 ? sellKg : Math.round((Number(item.importPricePerKg) || 0) * (1 + (Number(rxMarkupPct) || 0) / 100));
                  const itemSell = calcDryWeightPrice(item.gramsPerThang, effectiveSellKg);
                  return (
                    <div
                      key={item.rowId}
                      style={{
                        padding: 10,
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--border-hairline)',
                        background: 'var(--bg-canvas)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input
                          className="form-input"
                          style={{ flex: 1, padding: '6px 10px', fontSize: 13.5 }}
                          placeholder="Tên mặt hàng..."
                          value={item.name}
                          onChange={(e) => updateRxItem(item.rowId, { name: e.target.value })}
                        />
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <input
                            type="number"
                            min="0"
                            className="form-input tabular-nums"
                            style={{ width: 74, padding: '6px 8px', textAlign: 'right', fontWeight: 700 }}
                            value={item.gramsPerThang}
                            onChange={(e) => updateRxItem(item.rowId, { gramsPerThang: Number(e.target.value) || 0 })}
                          />
                          <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>g</span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ padding: '4px 6px', color: 'var(--danger)' }}
                          onClick={() => removeRxItem(item.rowId)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12 }}>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>Giá nhập (₫/kg):</span>
                          <input
                            className="form-input tabular-nums"
                            style={{ padding: '4px 8px', fontSize: 12.5, marginTop: 2 }}
                            inputMode="numeric"
                            value={item.importPricePerKg ? formatDots(item.importPricePerKg) : ''}
                            placeholder="0"
                            onChange={(e) => updateRxItem(item.rowId, { importPricePerKg: parseMoney(e.target.value) })}
                          />
                        </div>
                        <div>
                          <span style={{ color: 'var(--text-muted)' }}>Giá bán (₫/kg):</span>
                          <input
                            className="form-input tabular-nums"
                            style={{ padding: '4px 8px', fontSize: 12.5, marginTop: 2 }}
                            inputMode="numeric"
                            value={item.sellPricePerKg ? formatDots(item.sellPricePerKg) : ''}
                            placeholder="Tự tính theo lãi"
                            onChange={(e) => updateRxItem(item.rowId, { sellPricePerKg: parseMoney(e.target.value) })}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-secondary)' }}>
                        <span>Vốn 1 phần: <strong className="tabular-nums">{formatVND(itemImport)}</strong></span>
                        {rxPricingMode === 'herb' && (
                          <span>Bán 1 phần: <strong className="tabular-nums" style={{ color: 'var(--brand-primary)' }}>{formatVND(itemSell)}</strong></span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pricing mode */}
            <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: 12 }}>
              <label className="form-label">Cách tính giá bán theo trọng lượng khô</label>
              <div className="chip-row" style={{ marginBottom: 10 }}>
                <button
                  type="button"
                  className={`chip ${rxPricingMode === 'herb' ? 'active' : ''}`}
                  onClick={() => setRxPricingMode('herb')}
                >
                  Theo giá từng thành phần
                </button>
                <button
                  type="button"
                  className={`chip ${rxPricingMode === 'markup' ? 'active' : ''}`}
                  onClick={() => setRxPricingMode('markup')}
                >
                  Giá nhập + % Lãi
                </button>
                <button
                  type="button"
                  className={`chip ${rxPricingMode === 'flat_gram' ? 'active' : ''}`}
                  onClick={() => setRxPricingMode('flat_gram')}
                >
                  Đồng giá / gram khô
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {rxPricingMode === 'markup' && (
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">% Lãi trên giá nhập</label>
                    <input
                      type="number"
                      className="form-input tabular-nums"
                      value={rxMarkupPct}
                      onChange={(e) => setRxMarkupPct(Number(e.target.value) || 0)}
                    />
                  </div>
                )}
                {rxPricingMode === 'flat_gram' && (
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Đơn giá / 1g khô (VNĐ)</label>
                    <input
                      className="form-input tabular-nums"
                      inputMode="numeric"
                      value={rxFlatPerGram}
                      onChange={(e) => setRxFlatPerGram(formatMoneyInputValue(e.target.value))}
                    />
                  </div>
                )}
                {rxPricingMode === 'herb' && (
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">% Lãi dự phòng (nếu thiếu giá bán)</label>
                    <input
                      type="number"
                      className="form-input tabular-nums"
                      value={rxMarkupPct}
                      onChange={(e) => setRxMarkupPct(Number(e.target.value) || 0)}
                    />
                  </div>
                )}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Phí gia công / Đóng gói (1 phần)</label>
                  <input
                    className="form-input tabular-nums"
                    inputMode="numeric"
                    placeholder="0"
                    value={rxPrepFeePerThang}
                    onChange={(e) => setRxPrepFeePerThang(formatMoneyInputValue(e.target.value))}
                  />
                </div>
              </div>
            </div>

            {/* Summary box */}
            <div style={{ background: 'var(--brand-primary-soft)', borderRadius: 'var(--radius-md)', padding: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 13 }}>
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Định lượng / 1 phần:</span>{' '}
                  <strong className="tabular-nums">{formatDots(rxSummary.gramsPerThang)}g</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Tổng định lượng ({rxSummary.thang} phần):</span>{' '}
                  <strong className="tabular-nums">{formatDots(rxSummary.totalGrams)}g</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Tổng giá nhập (vốn):</span>{' '}
                  <strong className="tabular-nums" style={{ color: 'var(--danger)' }}>{formatVND(rxSummary.totalImport)}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Lãi gộp dự kiến:</span>{' '}
                  <strong className="tabular-nums" style={{ color: 'var(--success)' }}>+{formatVND(rxSummary.profit)}</strong>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border-strong)' }}>
                <span style={{ fontWeight: 700, fontSize: 14 }}>Thành tiền ({rxSummary.thang} phần)</span>
                <span className="tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: 'var(--brand-primary)' }}>
                  {formatVND(rxSummary.totalSell)}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!rxName.trim() || rxSummary.sellPerThang <= 0}
                onClick={savePrescriptionAsTemplate}
              >
                <BookmarkPlus size={16} /> Lưu sản phẩm mẫu
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={rxItems.length === 0 || rxSummary.totalSell <= 0}
                onClick={addPrescriptionToCart}
              >
                <Plus size={16} /> Đưa đơn vào hóa đơn
              </button>
            </div>
          </div>
        )}

        {/* Order Bill */}
        <div className="card" style={{ height: 'fit-content', position: 'sticky', top: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Receipt size={18} color="var(--brand-primary)" /> Hóa đơn chuyển khoản
            </h3>
            {cart.length > 0 && (
              <button className="btn btn-ghost btn-sm" onClick={() => setCart([])} style={{ color: 'var(--danger)' }}>
                <Trash2 size={14} /> Xóa hết
              </button>
            )}
          </div>

          {cart.length === 0 ? (
            <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13.5, background: 'var(--bg-canvas)', borderRadius: 'var(--radius-md)', marginBottom: 14 }}>
              Chạm vào dịch vụ bên cạnh để lên đơn cho khách
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
              {cart.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    paddingBottom: 10,
                    borderBottom: '1px solid var(--border-hairline)',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{item.name}</div>
                    <div className="tabular-nums" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      {formatVND(item.price)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button className="btn btn-secondary btn-sm" style={{ padding: '5px 8px' }} onClick={() => updateQty(item.id, -1)}>
                      <Minus size={13} />
                    </button>
                    <span className="tabular-nums" style={{ minWidth: 20, textAlign: 'center', fontWeight: 700 }}>
                      {item.qty}
                    </span>
                    <button className="btn btn-secondary btn-sm" style={{ padding: '5px 8px' }} onClick={() => updateQty(item.id, 1)}>
                      <Plus size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="chip-row" style={{ marginBottom: 10, alignItems: 'center' }}>
            {orderSlots.map((slot) => {
              const count = slot.id === activeSlotId ? cart.length : (slot.cart?.length || 0);
              return (
                <button
                  key={slot.id}
                  type="button"
                  className={`chip ${activeSlotId === slot.id ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => switchOrderSlot(slot.id)}
                >
                  {slot.label} {count > 0 ? `(${count})` : ''}
                </button>
              );
            })}
            {orderSlots.length < 4 && (
              <button
                type="button"
                className="chip"
                style={{ padding: '4px 10px', fontSize: 12, borderStyle: 'dashed' }}
                onClick={addOrderSlot}
              >
                + Đơn chờ
              </button>
            )}
            <button
              type="button"
              className="chip"
              style={{ padding: '4px 10px', fontSize: 12 }}
              onClick={() => setShowDraftsModal(true)}
            >
              <FileText size={12} style={{ display: 'inline', marginRight: 3 }} /> Nháp ({draftOrders.length})
            </button>
          </div>

          {/* Sapo Price Tier & VAT Quick Switcher */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
            <div>
              <label className="form-label" style={{ fontSize: 11.5 }}>Bảng giá áp dụng</label>
              <select className="form-select" style={{ padding: '6px 8px', fontSize: 12.5 }} value={priceTier} onChange={(e) => handleChangePriceTier(e.target.value)}>
                <option value="retail">Giá bán lẻ (Mặc định)</option>
                <option value="wholesale">Giá sỉ / Đại lý</option>
              </select>
            </div>
            <div>
              <label className="form-label" style={{ fontSize: 11.5 }}>Thuế VAT (%)</label>
              <select className="form-select" style={{ padding: '6px 8px', fontSize: 12.5 }} value={vatRate} onChange={(e) => setVatRate(Number(e.target.value) || 0)}>
                <option value={0}>0% (Không VAT)</option>
                <option value={5}>5% VAT</option>
                <option value={8}>8% VAT</option>
                <option value={10}>10% VAT</option>
              </select>
            </div>
          </div>

          {staff.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 4 }}>
                Nhân viên chốt đơn (1 chạm khi đông khách):
              </div>
              <div className="chip-row" style={{ paddingBottom: 2 }}>
                {sellerOptions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`chip ${selectedSeller.id === s.id ? 'active' : ''}`}
                    style={{ padding: '4px 10px', fontSize: 12 }}
                    onClick={() => setSellerId(s.id)}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div className="form-group">
              <label className="form-label">Tên khách hàng</label>
              <div style={{ position: 'relative' }}>
                <User size={15} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--text-muted)' }} />
                <input
                  className="form-input"
                  style={{ paddingLeft: 36 }}
                  placeholder="VD: Chị Lan..."
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Số điện thoại (CRM)</label>
              <div style={{ position: 'relative' }}>
                <Phone size={15} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--text-muted)' }} />
                <input
                  className="form-input tabular-nums"
                  style={{ paddingLeft: 36 }}
                  placeholder="09..."
                  value={customerPhone}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCustomerPhone(val);
                    const clean = val.replace(/\D/g, '');
                    if (clean.length >= 9) {
                      const found = customers.find((c) => (c.phone || '').replace(/\D/g, '') === clean);
                      if (found && !customerName.trim()) setCustomerName(found.name || '');
                    }
                  }}
                />
              </div>
            </div>
          </div>

          {matchedCustomer && (
            <div
              style={{
                marginBottom: 10,
                padding: '8px 10px',
                borderRadius: 'var(--radius-sm)',
                background: matchedCustomer.returnedCount > 0 ? '#FEF2F2' : matchedTier.bg,
                border: `1px solid ${matchedCustomer.returnedCount > 0 ? '#FCA5A5' : 'var(--border-hairline)'}`,
                fontSize: 12.5,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <strong style={{ color: matchedCustomer.returnedCount > 0 ? '#B91C1C' : matchedTier.color }}>
                  {matchedCustomer.name} • Hạng {matchedTier.label}
                </strong>
                <span>{matchedCustomer.ordersCount || 0} đơn • {formatVND(matchedCustomer.totalSpent || 0)}</span>
              </div>
              {matchedCustomer.returnedCount > 0 && (
                <div style={{ color: '#B91C1C', fontWeight: 700, marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <AlertTriangle size={13} /> Cảnh báo: SĐT từng hoàn / bom {matchedCustomer.returnedCount} đơn!
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleBarcodeSubmit} style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Barcode size={15} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-muted)' }} />
              <input
                className="form-input"
                style={{ paddingLeft: 32, paddingTop: 7, paddingBottom: 7, fontSize: 13 }}
                placeholder="Quét mã vạch hoặc gõ tên sản phẩm + Enter..."
                value={barcodeQuery}
                onChange={(e) => setBarcodeQuery(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-secondary btn-sm">Thêm</button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              title="Thêm sản phẩm / dịch vụ tùy chỉnh ngoài danh mục"
              onClick={() => setCustomItemOpen((v) => !v)}
            >
              <Plus size={14} /> Món lẻ
            </button>
          </form>

          {customItemOpen && (
            <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr auto', gap: 6, padding: 8, background: 'var(--bg-canvas)', borderRadius: 8, marginBottom: 10, border: '1px solid var(--border-hairline)' }}>
              <input
                className="form-input"
                style={{ padding: '6px 8px', fontSize: 12.5 }}
                placeholder="Tên món / dịch vụ tùy chỉnh..."
                value={customItemName}
                onChange={(e) => setCustomItemName(e.target.value)}
              />
              <input
                className="form-input tabular-nums"
                style={{ padding: '6px 8px', fontSize: 12.5 }}
                placeholder="Đơn giá (VNĐ)"
                value={customItemPrice}
                onChange={(e) => setCustomItemPrice(formatMoneyInputValue(e.target.value))}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const p = parseMoney(customItemPrice);
                  if (!customItemName.trim() || p <= 0) return;
                  addToCart({ id: `custom_${Date.now()}`, name: customItemName.trim(), price: p, duration: '1 phần' });
                  setCustomItemName('');
                  setCustomItemPrice('');
                  setCustomItemOpen(false);
                }}
              >
                + Đưa vào
              </button>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Giảm giá / Khuyến mãi (VNĐ)</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                inputMode="numeric"
                className="form-input tabular-nums"
                style={{ flex: 1 }}
                placeholder="0"
                value={discountInput}
                onChange={(e) => setDiscountInput(formatMoneyInputValue(e.target.value))}
              />
              {promos.length > 0 && (
                <select
                  className="form-select"
                  style={{ width: 'auto', maxWidth: 155, fontSize: 12 }}
                  value=""
                  onChange={(e) => {
                    const p = promos.find((x) => x.id === e.target.value);
                    if (!p) return;
                    if (Number(p.minOrder) > 0 && subtotal < Number(p.minOrder)) {
                      alert(`Mã ${p.code} áp dụng cho đơn từ ${formatVND(p.minOrder)} trở lên!`);
                      return;
                    }
                    const rawAmt = p.type === 'percent' ? Math.round((subtotal * (Number(p.value) || 0)) / 100) : (Number(p.value) || 0);
                    const finalAmt = Number(p.maxDiscount) > 0 ? Math.min(rawAmt, Number(p.maxDiscount)) : rawAmt;
                    setDiscountInput(formatDots(finalAmt));
                  }}
                >
                  <option value="">🏷️ Mã KM...</option>
                  {promos.map((p) => (
                    <option key={p.id} value={p.id}>{p.code} ({p.type === 'percent' ? `-${p.value}%` : `-${formatVND(p.value)}`})</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {vatAmount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 4 }}>
              <span>Thuế VAT ({vatRate}%):</span>
              <span className="tabular-nums">+{formatVND(vatAmount)}</span>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 0',
              borderTop: '1px solid var(--border-hairline)',
              marginBottom: 12,
            }}
          >
            <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Tổng chuyển khoản</span>
            <span className="tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: 'var(--brand-primary)' }}>
              {formatVND(finalTotal)}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px 16px', fontSize: 14.5 }}
              disabled={cart.length === 0 || finalTotal <= 0}
              onClick={openDirectConfirm}
            >
              <CheckCircle2 size={18} /> Xác nhận đã chuyển khoản (Nhập mã CK)
            </button>
            <button
              className="btn btn-secondary"
              style={{ width: '100%' }}
              disabled={cart.length === 0 || finalTotal <= 0}
              onClick={() => setShowQRModal(true)}
            >
              <QrCode size={17} /> Hiện mã QR {bankInfo ? bankInfo.id : ''}
            </button>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={cart.length === 0}
                onClick={saveCurrentAsDraft}
              >
                <Save size={15} /> Lưu đơn nháp
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={cart.length === 0 || finalTotal <= 0}
                onClick={() => setShowReceiptPreview(true)}
              >
                <Printer size={15} /> In hóa đơn K80
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Draft Orders Modal */}
      {showDraftsModal && (
        <div className="modal-backdrop" onClick={() => setShowDraftsModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Danh sách Đơn hàng nháp ({draftOrders.length})</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowDraftsModal(false)}><X size={18} /></button>
            </div>
            {draftOrders.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>Chưa có đơn hàng nháp nào.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '55vh', overflowY: 'auto' }}>
                {draftOrders.map((d) => (
                  <div key={d.id} style={{ padding: 10, borderRadius: 10, border: '1px solid var(--border-hairline)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div>
                      <strong>{d.customerName}</strong> {d.customerPhone && `(${d.customerPhone})`}
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {(d.cart || []).length} món • Tổng {formatVND(d.total || 0)}
                      </div>
                    </div>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => loadDraftIntoCart(d)}>
                      Mở đơn
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Direct Payment + Partial Debt + Delivery Checkout Modal (Sapo-grade) */}
      {showDirectModal && (() => {
        const paidVal = directAmt.trim() === '' ? finalTotal : parseMoney(directAmt);
        const remDebt = directPayMethod === 'Thu hộ (COD)' ? 0 : Math.max(0, finalTotal - paidVal);
        return (
          <div className="modal-backdrop" onClick={() => setShowDirectModal(false)}>
            <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 17.5, fontWeight: 700, color: 'var(--brand-primary)' }}>
                  Chốt đơn &amp; Thanh toán / Giao hàng
                </h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowDirectModal(false)}>
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={submitDirectConfirm}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div className="form-group">
                    <label className="form-label">Hình thức thanh toán</label>
                    <select className="form-select" value={directPayMethod} onChange={(e) => setDirectPayMethod(e.target.value)}>
                      <option value="Chuyển khoản">Chuyển khoản (VietQR)</option>
                      <option value="Tiền mặt">Tiền mặt tại quầy</option>
                      <option value="Thanh toán thẻ">Quẹt thẻ / POS NH</option>
                      <option value="Thu hộ (COD)">Thu hộ COD (Vận chuyển)</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Hình thức giao nhận</label>
                    <select className="form-select" value={deliveryMode} onChange={(e) => setDeliveryMode(e.target.value)}>
                      <option value="pickup">Giao tại quầy (Đã giao)</option>
                      <option value="carrier">Đẩy vận đơn giao tận nơi</option>
                    </select>
                  </div>
                </div>

                {directPayMethod !== 'Thu hộ (COD)' && (
                  <div className="form-group">
                    <label className="form-label">Số tiền khách thanh toán ngay (Tổng đơn: {formatVND(finalTotal)})</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      className="form-input tabular-nums"
                      value={directAmt}
                      onChange={(e) => setDirectAmt(formatMoneyInputValue(e.target.value))}
                    />
                    {remDebt > 0 && (
                      <div style={{ marginTop: 6, padding: '6px 10px', borderRadius: 8, background: 'var(--warning-soft)', color: '#92400E', fontSize: 12, fontWeight: 600 }}>
                        Thanh toán một phần: Khách còn thiếu <strong className="tabular-nums">{formatVND(remDebt)}</strong> → Tự động ghi vào Sổ Công nợ!
                      </div>
                    )}
                  </div>
                )}

                {(deliveryMode === 'carrier' || directPayMethod === 'Thu hộ (COD)') && (
                  <div style={{ padding: 10, borderRadius: 10, background: 'var(--bg-canvas)', border: '1px solid var(--border-hairline)', marginBottom: 12 }}>
                    <div className="form-group" style={{ marginBottom: 8 }}>
                      <label className="form-label">Hãng vận chuyển giao hàng</label>
                      <select className="form-select" value={shippingCarrier} onChange={(e) => setShippingCarrier(e.target.value)}>
                        {['GHTK', 'GHN', 'SPX', 'VTP', 'J&T', 'BEST', 'VNPOST', 'AHAMOVE'].map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Địa chỉ giao hàng *</label>
                      <input
                        className="form-input"
                        required
                        placeholder="Số nhà, đường, quận/huyện, tỉnh thành..."
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Mã giao dịch / Ghi chú đơn</label>
                  <input
                    className="form-input"
                    placeholder="Tùy chọn (VD: FT2635... hoặc ghi chú)"
                    value={directRef}
                    onChange={(e) => setDirectRef(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  <CheckCircle2 size={16} /> Xác nhận chốt đơn ({formatVND(finalTotal)})
                </button>
              </form>
            </div>
          </div>
        );
      })()}

      {/* VietQR Payment Modal */}
      {showQRModal && (
        <div className="modal-backdrop" onClick={() => setShowQRModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--brand-primary)' }}>
                Quét mã VietQR để thanh toán
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowQRModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div style={{ textAlign: 'center', background: 'var(--bg-canvas)', borderRadius: 'var(--radius-md)', padding: 16, marginBottom: 14 }}>
              {(settings.customQrImage || qrUrl) && (
                <img
                  src={settings.customQrImage || qrUrl}
                  alt="VietQR Huệ Vương Đường"
                  style={{ width: '100%', maxWidth: 250, borderRadius: 12, background: '#fff', padding: 8, boxShadow: 'var(--shadow-sm)' }}
                />
              )}

              <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 700, color: 'var(--brand-primary)', marginTop: 12 }}>
                {formatVND(finalTotal)}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                {bankInfo ? bankInfo.name : settings.bankId} •{' '}
                <strong className="tabular-nums">{settings.accountNumber}</strong>
                <button
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '2px 6px', marginLeft: 4 }}
                  onClick={() => onCopy(settings.accountNumber, 'Đã sao chép số tài khoản')}
                >
                  <Copy size={13} />
                </button>
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                Chủ TK: {settings.accountName} • ND: <strong>{transferNote}</strong>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Mã chuyển tiền (nếu có)</label>
              <input
                className="form-input"
                placeholder="VD: FT2635..."
                value={qrRef}
                onChange={(e) => setQrRef(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowQRModal(false)}>
                Để sau
              </button>
              <button className="btn btn-primary" style={{ flex: 2 }} onClick={finalizeQRPayment}>
                <CheckCircle2 size={18} /> Đã nhận tiền vào TK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Service Modal */}
      {editingService && (
        <div className="modal-backdrop" onClick={() => setEditingService(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
                {editingService === 'new' ? 'Thêm sản phẩm / dịch vụ mới' : 'Chỉnh sửa sản phẩm / dịch vụ'}
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditingService(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveService}>
              <div className="form-group">
                <label className="form-label">Tên sản phẩm / Dịch vụ *</label>
                <input
                  className="form-input"
                  required
                  placeholder="VD: Sản phẩm bán chạy / Combo B"
                  value={srvForm.name}
                  onChange={(e) => setSrvForm({ ...srvForm, name: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Mã SKU</label>
                  <input className="form-input" placeholder="VD: SP-001" value={srvForm.sku} onChange={(e) => setSrvForm({ ...srvForm, sku: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Mã vạch / Barcode</label>
                  <input className="form-input tabular-nums" placeholder="893..." value={srvForm.barcode} onChange={(e) => setSrvForm({ ...srvForm, barcode: e.target.value })} />
                </div>
              </div>

              {/* Herb & Dosage Detail Editor */}
              <div style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border-hairline)', borderRadius: 'var(--radius-md)', padding: 12, marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 6, flexWrap: 'wrap' }}>
                  <label className="form-label" style={{ marginBottom: 0, color: 'var(--brand-primary)' }}>
                    Thành phần / Nguyên liệu ({(srvForm.ingredients || []).length})
                  </label>
                  {(srvForm.ingredients || []).length > 0 && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 8px', fontSize: 12 }}
                      onClick={loadSrvIntoCalculator}
                    >
                      <Calculator size={13} /> Tính nhiều phần
                    </button>
                  )}
                </div>

                {(srvForm.ingredients || []).length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 210, overflowY: 'auto', marginBottom: 8 }}>
                    {srvForm.ingredients.map((ing, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          background: 'var(--bg-surface)',
                          padding: '5px 8px',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      >
                        <input
                          className="form-input"
                          style={{ flex: 1, padding: '5px 8px', fontSize: 13 }}
                          placeholder="Tên mặt hàng..."
                          value={ing.name}
                          onChange={(e) => updateSrvIngredient(idx, { name: e.target.value })}
                        />
                        <input
                          type="number"
                          min="0"
                          className="form-input tabular-nums"
                          style={{ width: 64, padding: '5px 6px', fontSize: 13, textAlign: 'right', fontWeight: 700 }}
                          value={ing.grams}
                          onChange={(e) => updateSrvIngredient(idx, { grams: Number(e.target.value) || 0 })}
                        />
                        <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>g</span>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ padding: '4px 6px', color: 'var(--danger)' }}
                          onClick={() => removeSrvIngredient(idx)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 6 }}>
                  <select
                    className="form-select"
                    style={{ flex: 1, padding: '6px 10px', fontSize: 13 }}
                    value=""
                    onChange={(e) => {
                      if (e.target.value) addSupplyToSrv(e.target.value);
                    }}
                  >
                    <option value="">+ Thêm mặt hàng từ kho...</option>
                    {supplies.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '6px 10px', fontSize: 12.5 }}
                    onClick={addCustomHerbToSrv}
                  >
                    <Plus size={14} /> Thành phần ngoài
                  </button>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Giá bán lẻ (VNĐ) *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="form-input tabular-nums"
                    required
                    placeholder="110.000"
                    value={srvForm.price}
                    onChange={(e) => setSrvForm({ ...srvForm, price: formatMoneyInputValue(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Giá sỉ / Đại lý</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="form-input tabular-nums"
                    placeholder="85.000"
                    value={srvForm.wholesalePrice}
                    onChange={(e) => setSrvForm({ ...srvForm, wholesalePrice: formatMoneyInputValue(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Giá nhập / Vốn</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="form-input tabular-nums"
                    placeholder="68.000"
                    value={srvForm.importPrice}
                    onChange={(e) => setSrvForm({ ...srvForm, importPrice: formatMoneyInputValue(e.target.value) })}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Giá so sánh / Giá gốc</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="form-input tabular-nums"
                    placeholder="VD: 150.000"
                    value={srvForm.compareAtPrice}
                    onChange={(e) => setSrvForm({ ...srvForm, compareAtPrice: formatMoneyInputValue(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Vị trí lưu kho</label>
                  <input
                    className="form-input"
                    placeholder="VD: Kệ A2 - Tầng 3"
                    value={srvForm.storageLocation}
                    onChange={(e) => setSrvForm({ ...srvForm, storageLocation: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Thuộc tính / Biến thể (Màu, Size... cách nhau dấu phẩy)</label>
                <input
                  className="form-input"
                  placeholder="VD: Đen - M, Đen - L, Trắng - S"
                  value={srvForm.variantsText}
                  onChange={(e) => setSrvForm({ ...srvForm, variantsText: e.target.value })}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Định lượng / Trọng lượng (g)</label>
                  <input
                    type="number"
                    className="form-input tabular-nums"
                    placeholder="120"
                    value={srvForm.dryWeight}
                    onChange={(e) => setSrvForm({ ...srvForm, dryWeight: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Quy cách / Thời lượng</label>
                  <input
                    className="form-input"
                    placeholder="VD: 1 hộp / 1 cái / 100g"
                    value={srvForm.duration}
                    onChange={(e) => setSrvForm({ ...srvForm, duration: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phân loại</label>
                <select
                  className="form-select"
                  value={srvForm.category}
                  onChange={(e) => setSrvForm({ ...srvForm, category: e.target.value })}
                >
                  {SERVICE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {editingService !== 'new' && (
                  <button
                    type="button"
                    className="btn btn-danger-soft"
                    onClick={() =>
                      onRequestConfirm({
                        title: 'Xóa sản phẩm / dịch vụ',
                        message: 'Bạn có chắc chắn muốn xóa sản phẩm / dịch vụ này khỏi danh sách không?',
                        confirmLabel: 'Xóa',
                        onConfirm: () => {
                          onDeleteService(editingService);
                          setEditingService(null);
                        },
                      })
                    }
                  >
                    Xóa
                  </button>
                )}
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  {editingService === 'new' ? 'Lưu sản phẩm / dịch vụ' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showReceiptPreview && (() => {
        const activePaper = settings?.printPaperSize || 'K80';
        return (
          <div className="modal-backdrop" onClick={() => setShowReceiptPreview(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>
                  Xem trước Hóa đơn ({activePaper})
                </h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowReceiptPreview(false)}>
                  <X size={18} />
                </button>
              </div>
              <div style={{ background: '#fff', border: '1px dashed var(--border-strong)', borderRadius: 10, padding: 14, fontSize: 12.5, color: '#0F172A' }}>
                {settings.printLogoOnReceipt !== false && (
                  <>
                    <div style={{ textAlign: 'center', fontWeight: 800, fontSize: 15 }}>{settings.shopName || 'Quản lý bán hàng thông minh'}</div>
                    {settings.slogan && <div style={{ textAlign: 'center', fontSize: 11.5, color: '#475569', marginBottom: 4 }}>{settings.slogan}</div>}
                  </>
                )}
                {settings.printShowAddress !== false && (settings.address || settings.ownerPhone) && (
                  <div style={{ textAlign: 'center', fontSize: 11, color: '#64748B', marginBottom: 6 }}>
                    {[settings.address, settings.ownerPhone].filter(Boolean).join(' • ')}
                  </div>
                )}
                <div style={{ textAlign: 'center', fontWeight: 800, fontSize: 13.5, letterSpacing: '0.03em', margin: '4px 0 6px' }}>
                  {settings.receiptTitle || 'HÓA ĐƠN BÁN HÀNG'}
                </div>
                <div style={{ borderTop: '1px dashed #CBD5E1', paddingTop: 6, marginBottom: 6 }}>
                  {settings.printShowCustomer !== false && (
                    <div><strong>Khách:</strong> {customerName.trim() || 'Khách lẻ'} {customerPhone ? `(${customerPhone})` : ''}</div>
                  )}
                  <div><strong>Ngày:</strong> {new Date().toLocaleString('vi-VN')}</div>
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 8 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px dashed #CBD5E1', textAlign: 'left' }}>
                      <th style={{ padding: '4px 0' }}>Mục</th>
                      <th style={{ padding: '4px 0', textAlign: 'right' }}>SL</th>
                      <th style={{ padding: '4px 0', textAlign: 'right' }}>Tiền</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map((c) => (
                      <tr key={c.id} style={{ borderBottom: '1px dashed #E2E8F0' }}>
                        <td style={{ padding: '4px 0' }}>{c.name}</td>
                        <td style={{ padding: '4px 0', textAlign: 'right' }}>{c.qty}</td>
                        <td style={{ padding: '4px 0', textAlign: 'right' }}>{formatVND(c.price * c.qty)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div style={{ textAlign: 'right', fontWeight: 800, fontSize: 15 }}>TỔNG CỘNG: {formatVND(finalTotal)}</div>
                {settings.printShowQr !== false && qrUrl && (
                  <div style={{ textAlign: 'center', marginTop: 10 }}>
                    <img src={qrUrl} alt="QR" style={{ width: 130, height: 130, borderRadius: 6 }} />
                    <div style={{ fontSize: 11, color: '#475569' }}>{settings.bankId} {settings.accountNumber} — {settings.accountName}</div>
                  </div>
                )}
                {settings.receiptNote && (
                  <div style={{ textAlign: 'center', fontSize: 11, fontStyle: 'italic', color: '#475569', marginTop: 8 }}>{settings.receiptNote}</div>
                )}
                <div style={{ textAlign: 'center', fontSize: 11.5, fontWeight: 700, marginTop: 4 }}>
                  {settings.receiptFooter || 'Cảm ơn quý khách & hẹn gặp lại!'}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                {PRINT_PAPER_SIZES.map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    className={`btn btn-sm ${activePaper === sz.id ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ flex: '1 1 auto', fontSize: 12 }}
                    onClick={() =>
                      printReceiptWindow({
                        shopName: settings.shopName,
                        slogan: settings.slogan,
                        address: settings.address,
                        phone: settings.ownerPhone,
                        customerName: customerName.trim() || 'Khách lẻ',
                        customerPhone: customerPhone.trim(),
                        staffName: activeStaff?.name || 'Chủ cửa hàng',
                        serviceName: serviceSummary,
                        items: cart.map((c) => ({ name: c.name, sku: c.sku, qty: c.qty, amount: c.price * c.qty })),
                        totalAmount: finalTotal,
                        discountAmount,
                        taxPct: vatRate,
                        taxAmount: vatAmount,
                        qrUrl,
                        transferContent: transferNote,
                        bankInfo: `${settings.bankId} ${settings.accountNumber} - ${settings.accountName}`,
                        paperSize: sz.id,
                        printStyle: settings.printStyle || 'modern',
                        receiptTitle: settings.receiptTitle || 'HÓA ĐƠN BÁN HÀNG',
                        receiptNote: settings.receiptNote,
                        receiptFooter: settings.receiptFooter,
                        showLogo: settings.printLogoOnReceipt !== false,
                        showAddress: settings.printShowAddress !== false,
                        showStaff: settings.printShowStaff !== false,
                        showCustomer: settings.printShowCustomer !== false,
                        showQr: settings.printShowQr !== false,
                      })
                    }
                  >
                    <Printer size={13} /> In {sz.id}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
