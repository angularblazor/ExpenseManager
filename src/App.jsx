import { useEffect, useMemo, useState } from 'react';
import { useMsal } from '@azure/msal-react';
import { InteractionRequiredAuthError } from '@azure/msal-browser';
import {
  Alert, Avatar, Button, Card, DatePicker, Dropdown, Form, Input, InputNumber, Layout,
  Menu, Modal, Progress, Select, Space, Statistic, Table, Tag, Typography, message,
} from 'antd';
import {
  AppstoreOutlined, BarChartOutlined, BellOutlined,
  CalendarOutlined, CarOutlined, CoffeeOutlined, CreditCardOutlined, DeleteOutlined,
  EditOutlined, EllipsisOutlined, FileTextOutlined, HomeOutlined, LogoutOutlined,
  PlusOutlined, SearchOutlined, ShoppingOutlined, WalletOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const API = import.meta.env.VITE_API_BASE_URL || 'https://localhost:7043/api';
const API_SCOPE = import.meta.env.VITE_API_SCOPE;
const ENTRA_READY = Boolean(import.meta.env.VITE_ENTRA_CLIENT_ID && import.meta.env.VITE_ENTRA_TENANT_ID && import.meta.env.VITE_API_SCOPE);
const COLORS = ['#635bff', '#25b7a5', '#ff9d55', '#ed6a8a', '#4b9cf5', '#a786e8', '#f4c44e', '#79bd75', '#8c9aaa'];
const CATEGORY_ICONS = { Housing: <HomeOutlined />, Utilities: <AppstoreOutlined />, Groceries: <ShoppingOutlined />, Transportation: <CarOutlined />, Healthcare: <PlusOutlined />, Dining: <CoffeeOutlined />, Entertainment: <BarChartOutlined />, Shopping: <ShoppingOutlined />, Education: <FileTextOutlined />, Travel: <CalendarOutlined />, Insurance: <CreditCardOutlined />, 'Personal Care': <AppstoreOutlined />, Subscriptions: <CreditCardOutlined />, Other: <WalletOutlined /> };
const seedCategories = ['Housing', 'Utilities', 'Groceries', 'Transportation', 'Healthcare', 'Dining', 'Entertainment', 'Shopping', 'Education', 'Travel', 'Insurance', 'Personal Care', 'Subscriptions', 'Other'].map((name, i) => ({ id: i + 1, name, color: COLORS[i % COLORS.length], isSystem: true }));
const seedExpenses = [
  { id: 1, title: 'Monthly rent', categoryId: 1, amount: 1850, date: dayjs().date(2).format('YYYY-MM-DD'), note: 'Apartment lease' },
  { id: 2, title: 'Weekly groceries', categoryId: 3, amount: 126.45, date: dayjs().date(4).format('YYYY-MM-DD'), note: 'Market basket' },
  { id: 3, title: 'Electricity bill', categoryId: 2, amount: 84.2, date: dayjs().date(7).format('YYYY-MM-DD'), note: '' },
  { id: 4, title: 'Coffee & lunch', categoryId: 6, amount: 32.8, date: dayjs().date(9).format('YYYY-MM-DD'), note: '' },
  { id: 5, title: 'Metro pass', categoryId: 4, amount: 68, date: dayjs().date(12).format('YYYY-MM-DD'), note: 'Monthly pass' },
  { id: 6, title: 'Streaming bundle', categoryId: 13, amount: 24.99, date: dayjs().date(14).format('YYYY-MM-DD'), note: '' },
  { id: 7, title: 'Pharmacy', categoryId: 5, amount: 18.5, date: dayjs().date(16).format('YYYY-MM-DD'), note: '' },
  { id: 8, title: 'Dinner with friends', categoryId: 6, amount: 76.3, date: dayjs().date(19).format('YYYY-MM-DD'), note: '' },
];
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function App() {
  const { instance, accounts } = useMsal();
  const [active, setActive] = useState('overview');
  const [categories, setCategories] = useState(seedCategories);
  const [expenses, setExpenses] = useState(seedExpenses);
  const [month, setMonth] = useState(dayjs());
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState({ open: false, kind: 'expense', record: null });
  const [form] = Form.useForm();
  const account = accounts[0];
  const configuredAccount = account && account.username;

  const apiFetch = async (path, options = {}) => {
    if (!configuredAccount || !API_SCOPE) throw new Error('API is not connected');
    let token;
    try {
      ({ accessToken: token } = await instance.acquireTokenSilent({ scopes: [API_SCOPE], account }));
    } catch (error) {
      if (error instanceof InteractionRequiredAuthError) {
        ({ accessToken: token } = await instance.acquireTokenPopup({ scopes: [API_SCOPE], account }));
      } else throw error;
    }
    const response = await fetch(`${API}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options.headers } });
    if (!response.ok) throw new Error(`API request failed (${response.status})`);
    return response.status === 204 ? null : response.json();
  };

  useEffect(() => {
    if (!configuredAccount) return;
    let activeRequest = true;
    Promise.all([apiFetch('/categories'), apiFetch('/expenses')]).then(([apiCategories, apiExpenses]) => {
      if (!activeRequest) return;
      const normalizedCategories = apiCategories.map((cat) => ({ id: cat.id, name: cat.name, color: cat.color, isSystem: cat.isSystem }));
      setCategories(normalizedCategories);
      setExpenses(apiExpenses.map((item) => ({
        id: item.id,
        title: item.title,
        amount: Number(item.amount),
        date: item.expenseDate,
        note: item.note || '',
        categoryId: item.categoryId,
      })));
    }).catch(() => {
      if (activeRequest) message.warning('Could not reach the API. Showing preview data instead.');
    });
    return () => { activeRequest = false; };
  }, [configuredAccount, account, instance]);

  const monthExpenses = useMemo(() => expenses.filter((item) => dayjs(item.date).isSame(month, 'month')), [expenses, month]);
  const total = monthExpenses.reduce((sum, item) => sum + Number(item.amount), 0);
  const previousMonthExpenses = expenses.filter((item) => dayjs(item.date).isSame(month.subtract(1, 'month'), 'month'));
  const previousTotal = previousMonthExpenses.reduce((sum, item) => sum + Number(item.amount), 0);
  const spendingChange = previousTotal ? ((total - previousTotal) / previousTotal) * 100 : null;
  const transactionChange = monthExpenses.length - previousMonthExpenses.length;
  const daysElapsed = month.isSame(dayjs(), 'month') ? dayjs().date() : month.daysInMonth();
  const categoryTotals = useMemo(() => categories.map((cat) => ({ ...cat, value: monthExpenses.filter((item) => item.categoryId === cat.id).reduce((sum, item) => sum + Number(item.amount), 0) })).filter((cat) => cat.value > 0).sort((a, b) => b.value - a.value), [categories, monthExpenses]);
  const filteredExpenses = monthExpenses.filter((item) => `${item.title} ${categories.find((cat) => cat.id === item.categoryId)?.name || ''}`.toLowerCase().includes(search.toLowerCase()));
  const openModal = (kind, record = null) => {
    setModal({ open: true, kind, record });
    if (kind === 'expense') form.setFieldsValue(record ? { ...record, date: dayjs(record.date) } : { date: dayjs(), categoryId: categories[0]?.id });
    if (kind === 'category') form.setFieldsValue(record || {});
  };
  const saveRecord = async (values) => {
    try {
      if (modal.kind === 'expense') {
        const item = { ...values, date: values.date.format('YYYY-MM-DD'), amount: Number(values.amount) };
        if (modal.record) {
          const updated = { ...modal.record, ...item };
          setExpenses((all) => all.map((row) => row.id === updated.id ? updated : row));
          try { await apiFetch(`/expenses/${updated.id}`, { method: 'PUT', body: JSON.stringify({ title: item.title, amount: item.amount, expenseDate: item.date, categoryId: item.categoryId, note: item.note || null }) }); } catch { /* Local demo mode remains usable until API configuration is complete. */ }
        } else {
          const newItem = { ...item, id: Date.now() };
          setExpenses((all) => [newItem, ...all]);
          try {
            const saved = await apiFetch('/expenses', { method: 'POST', body: JSON.stringify({ title: item.title, amount: item.amount, expenseDate: item.date, categoryId: item.categoryId, note: item.note || null }) });
            if (saved?.id) setExpenses((all) => all.map((row) => row.id === newItem.id ? { ...newItem, id: saved.id } : row));
          } catch { /* Local demo mode remains usable until API configuration is complete. */ }
        }
      } else {
        const item = { ...values, color: modal.record?.color || COLORS[categories.length % COLORS.length] };
        if (modal.record) {
          setCategories((all) => all.map((row) => row.id === modal.record.id ? { ...row, ...item } : row));
          try { await apiFetch(`/categories/${modal.record.id}`, { method: 'PUT', body: JSON.stringify(item) }); } catch { /* Local demo mode remains usable until API configuration is complete. */ }
        } else {
          const created = { ...item, id: Date.now() };
          setCategories((all) => [...all, created]);
          try {
            const saved = await apiFetch('/categories', { method: 'POST', body: JSON.stringify(item) });
            if (saved?.id) setCategories((all) => all.map((row) => row.id === created.id ? { ...created, id: saved.id } : row));
          } catch { /* Local demo mode remains usable until API configuration is complete. */ }
        }
      }
      message.success(`${modal.kind === 'expense' ? 'Expense' : 'Category'} saved`);
      setModal({ open: false, kind: 'expense', record: null });
      form.resetFields();
    } catch { /* Form validation errors are presented by Ant Design. */ }
  };
  const removeExpense = (record) => Modal.confirm({ title: 'Delete this expense?', content: `${record.title} · ${currency.format(record.amount)}`, okText: 'Delete', okButtonProps: { danger: true }, onOk: async () => { setExpenses((all) => all.filter((row) => row.id !== record.id)); try { await apiFetch(`/expenses/${record.id}`, { method: 'DELETE' }); } catch { /* Local demo mode remains usable until API configuration is complete. */ } message.success('Expense removed'); } });
  const removeCategory = (record) => Modal.confirm({ title: 'Delete category?', content: 'Expenses in this category will remain in your records.', okText: 'Delete', okButtonProps: { danger: true }, onOk: async () => { setCategories((all) => all.filter((row) => row.id !== record.id)); try { await apiFetch(`/categories/${record.id}`, { method: 'DELETE' }); } catch { /* Local demo mode remains usable until API configuration is complete. */ } message.success('Category removed'); } });

  const columns = [
    { title: 'EXPENSE', dataIndex: 'title', render: (title, row) => <div className="expense-cell"><span className="category-icon" style={{ background: `${categories.find((c) => c.id === row.categoryId)?.color || COLORS[0]}18`, color: categories.find((c) => c.id === row.categoryId)?.color || COLORS[0] }}>{CATEGORY_ICONS[categories.find((c) => c.id === row.categoryId)?.name] || <WalletOutlined />}</span><span><b>{title}</b><small>{row.note || '—'}</small></span></div> },
    { title: 'CATEGORY', dataIndex: 'categoryId', render: (id) => { const cat = categories.find((c) => c.id === id); return <Tag bordered={false} color="processing">{cat?.name || 'Uncategorized'}</Tag>; } },
    { title: 'DATE', dataIndex: 'date', render: (value) => dayjs(value).format('MMM D, YYYY') },
    { title: 'AMOUNT', dataIndex: 'amount', align: 'right', render: (value) => <b className="amount">{currency.format(value)}</b> },
    { title: '', key: 'actions', align: 'right', render: (_, row) => <Space><Button type="text" icon={<EditOutlined />} aria-label="Edit expense" onClick={() => openModal('expense', row)} /><Button type="text" danger icon={<DeleteOutlined />} aria-label="Delete expense" onClick={() => removeExpense(row)} /></Space> },
  ];
  const navItems = [
    { key: 'overview', icon: <AppstoreOutlined />, label: 'Overview' },
    { key: 'expenses', icon: <FileTextOutlined />, label: 'Expenses' },
    { key: 'categories', icon: <WalletOutlined />, label: 'Categories' },
  ];
  const pageTitle = { overview: 'Good morning, Alex', expenses: 'Expenses', categories: 'Categories' }[active];
  const monthlyBars = [-5, -4, -3, -2, -1, 0].map((offset) => { const d = month.add(offset, 'month'); const amount = expenses.filter((e) => dayjs(e.date).isSame(d, 'month')).reduce((sum, e) => sum + Number(e.amount), 0); return { month: d.format('MMM'), amount: amount || (configuredAccount ? 0 : [2700, 3180, 2460, 2890, 3210, 2250][offset + 5]) }; });

  return <Layout className="app-shell">
    <Layout.Sider className="sidebar" width={248} breakpoint="lg" collapsedWidth="0">
      <div className="brand"><div className="brand-mark"><WalletOutlined /></div><span>ledgerly</span></div>
      <div className="workspace-label">WORKSPACE</div>
      <Menu mode="inline" selectedKeys={[active]} items={navItems} onClick={({ key }) => setActive(key)} className="side-menu" />
      <div className="sidebar-bottom"><div className="upgrade-card"><span className="sparkle">✦</span><b>Your money, in focus.</b><p>Simple insights for smarter spending.</p><Button type="link" onClick={() => setActive('overview')}>Explore insights ↗</Button></div>
        <div className="profile-row"><Avatar style={{ background: '#dedbff', color: '#554ce1' }}>{configuredAccount ? account.name?.[0] || 'A' : 'A'}</Avatar><span><b>{configuredAccount ? account.name || account.username : 'Alex Morgan'}</b><small>{configuredAccount ? account.username : 'Personal account'}</small></span><Dropdown menu={{ items: [{ key: 'signout', icon: <LogoutOutlined />, label: 'Sign out', onClick: () => instance.logoutPopup() }] }} trigger={['click']}><Button type="text" icon={<EllipsisOutlined />} aria-label="Account options" /></Dropdown></div>
      </div>
    </Layout.Sider>
    <Layout className="main-layout"><header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <b>{active === 'overview' ? 'Overview' : pageTitle}</b></div><Space size={14}>{ENTRA_READY && !configuredAccount && <Button type="primary" size="small" onClick={() => instance.loginPopup({ scopes: API_SCOPE ? [API_SCOPE] : [] })}>Sign in</Button>}{configuredAccount && <Button type="text" size="small" onClick={() => instance.logoutPopup()}>Sign out</Button>}<Button type="text" shape="circle" icon={<BellOutlined />} /><Avatar size="small" style={{ background: '#dedbff', color: '#554ce1' }}>{configuredAccount ? account.name?.[0] || 'A' : 'A'}</Avatar><span className="top-user">{configuredAccount ? account.name || account.username : 'Alex Morgan'}</span></Space></header>
      <Layout.Content className="content"><div className="page-heading"><div><div className="eyebrow">YOUR FINANCIAL SNAPSHOT</div><Typography.Title level={2}>{pageTitle}</Typography.Title><p>{active === 'overview' ? 'Here’s what’s happening with your money.' : active === 'expenses' ? 'Keep track of where your money goes.' : 'Organize your spending, your way.'}</p></div><Space wrap>{active !== 'categories' && <DatePicker picker="month" allowClear={false} value={month} onChange={(v) => v && setMonth(v)} suffixIcon={<CalendarOutlined />} />}{active !== 'categories' ? <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal('expense')}>Add expense</Button> : <Button type="primary" icon={<PlusOutlined />} onClick={() => openModal('category')}>Add category</Button>}</Space></div>
      {!ENTRA_READY && <Alert className="config-alert" type="info" showIcon message="Preview mode is active" description="Sample data is shown locally. Add your Entra IDs to .env and configure the API to enable sign-in and persistent storage." closable />}
      {active === 'overview' && <>
        <div className="stats-grid"><Card className="stat-card total-card"><div className="stat-label">TOTAL SPENT <span className="stat-icon purple"><WalletOutlined /></span></div><Statistic value={total} precision={2} prefix="$" /><div className="stat-foot"><Tag bordered={false} color={spendingChange === null ? 'default' : spendingChange <= 0 ? 'success' : 'error'}>{spendingChange === null ? '—' : `${spendingChange > 0 ? '+' : ''}${spendingChange.toFixed(1)}%`}</Tag><span>{spendingChange === null ? 'no prior-month data' : 'vs. last month'}</span></div></Card><Card className="stat-card"><div className="stat-label">TRANSACTIONS <span className="stat-icon mint"><FileTextOutlined /></span></div><Statistic value={monthExpenses.length} /><div className="stat-foot"><span className={transactionChange <= 0 ? 'positive' : ''}>{transactionChange > 0 ? '+' : ''}{transactionChange}</span><span>vs. last month</span></div></Card><Card className="stat-card"><div className="stat-label">TOP CATEGORY <span className="stat-icon peach"><ShoppingOutlined /></span></div><div className="top-category-stat">{categoryTotals[0]?.name || '—'}</div><div className="stat-foot"><span>{categoryTotals[0] ? currency.format(categoryTotals[0].value) : '$0.00'} this month</span></div></Card><Card className="stat-card"><div className="stat-label">DAILY AVERAGE <span className="stat-icon blue"><BarChartOutlined /></span></div><Statistic value={total / Math.max(daysElapsed, 1)} precision={2} prefix="$" /><div className="stat-foot"><span>Based on {daysElapsed} days</span></div></Card></div>
        <div className="chart-grid"><Card title="Spending trends" extra={<span className="muted-extra">Last 6 months</span>} className="chart-card"><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={monthlyBars} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f1f5" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#9296a8', fontSize: 12 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#9296a8', fontSize: 12 }} tickFormatter={(v) => `$${v / 1000}k`} /><Tooltip formatter={(v) => currency.format(v)} cursor={{ fill: '#f7f7fb' }} /><Bar dataKey="amount" name="Spending" fill="#635bff" radius={[6, 6, 0, 0]} barSize={30} /></BarChart></ResponsiveContainer></div></Card>
          <Card title="By category" extra={<Button type="link" onClick={() => setActive('categories')}>See all</Button>} className="chart-card category-chart-card"><div className="donut-area"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryTotals} dataKey="value" nameKey="name" innerRadius={62} outerRadius={88} paddingAngle={3} stroke="none">{categoryTotals.map((entry) => <Cell key={entry.id} fill={entry.color} />)}</Pie><Tooltip formatter={(v) => currency.format(v)} /></PieChart></ResponsiveContainer><div className="donut-center"><b>{currency.format(total)}</b><small>Total spent</small></div></div><div className="category-legend">{categoryTotals.slice(0, 4).map((cat) => <div className="legend-row" key={cat.id}><span className="legend-dot" style={{ background: cat.color }} /><span>{cat.name}</span><b>{currency.format(cat.value)}</b></div>)}</div></Card></div>
        <Card title="Recent expenses" extra={<Button type="link" onClick={() => setActive('expenses')}>View all expenses <span>→</span></Button>} className="table-card"><Table rowKey="id" columns={columns} dataSource={monthExpenses.slice(0, 5)} pagination={false} /></Card>
      </>}
      {active === 'expenses' && <Card className="table-card full-table"><div className="table-tools"><Typography.Title level={4}>All expenses <Tag bordered={false}>{monthExpenses.length}</Tag></Typography.Title><Input allowClear prefix={<SearchOutlined />} placeholder="Search expenses" value={search} onChange={(e) => setSearch(e.target.value)} className="search-input" /></div><Table rowKey="id" columns={columns} dataSource={filteredExpenses} pagination={{ pageSize: 8, showSizeChanger: false }} /></Card>}
      {active === 'categories' && <Card className="table-card full-table"><div className="table-tools"><div><Typography.Title level={4}>Your categories <Tag bordered={false}>{categories.length}</Tag></Typography.Title><p className="muted-text">Categories help you understand your spending habits.</p></div></div><div className="category-grid">{categories.map((cat) => { const spent = expenses.filter((e) => e.categoryId === cat.id && dayjs(e.date).isSame(month, 'month')).reduce((s, e) => s + Number(e.amount), 0); return <Card key={cat.id} className="category-tile"><div className="tile-top"><span className="category-icon large" style={{ color: cat.color, background: `${cat.color}18` }}>{CATEGORY_ICONS[cat.name] || <WalletOutlined />}</span>{!cat.isSystem && <Dropdown menu={{ items: [{ key: 'edit', icon: <EditOutlined />, label: 'Edit', onClick: () => openModal('category', cat) }, { key: 'delete', icon: <DeleteOutlined />, label: 'Delete', danger: true, onClick: () => removeCategory(cat) }] }} trigger={['click']}><Button type="text" icon={<EllipsisOutlined />} /></Dropdown>}</div><b>{cat.name}</b><p>{currency.format(spent)} <span>this month</span></p><Progress percent={total ? Math.min(Math.round(spent / total * 100), 100) : 0} showInfo={false} strokeColor={cat.color} trailColor="#f0f1f6" size="small" /></Card>; })}</div></Card>}
      <footer className="footer-note">Made for a clearer view of your finances <span>·</span> {month.format('MMMM YYYY')}</footer>
      </Layout.Content>
    </Layout>
    <Modal title={`${modal.record ? 'Edit' : 'Add'} ${modal.kind}`} open={modal.open} onCancel={() => { setModal({ ...modal, open: false }); form.resetFields(); }} onOk={() => form.submit()} okText="Save" destroyOnClose>
      <Form form={form} layout="vertical" onFinish={saveRecord} requiredMark={false} className="entry-form">
        {modal.kind === 'expense' ? <><Form.Item name="title" label="Expense name" rules={[{ required: true, message: 'Enter an expense name' }]}><Input placeholder="e.g. Grocery shopping" /></Form.Item><div className="form-two"><Form.Item name="amount" label="Amount" rules={[{ required: true, message: 'Enter an amount' }]}><InputNumber min={0.01} precision={2} prefix="$" placeholder="0.00" style={{ width: '100%' }} /></Form.Item><Form.Item name="date" label="Date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></div><Form.Item name="categoryId" label="Category" rules={[{ required: true, message: 'Choose a category' }]}><Select options={categories.map((c) => ({ value: c.id, label: c.name }))} placeholder="Choose category" /></Form.Item><Form.Item name="note" label="Note"><Input placeholder="Add a note (optional)" /></Form.Item></> : <><Form.Item name="name" label="Category name" rules={[{ required: true, message: 'Enter a category name' }]}><Input placeholder="e.g. Pets" /></Form.Item></>}
      </Form>
    </Modal>
  </Layout>;
}

export default App;
