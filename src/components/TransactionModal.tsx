import { useState, useEffect } from 'react'
import Modal from './ui/Modal'
import { useData } from '../context/DataContext'
import { todayISO } from '../lib/utils'
import type { TransactionType } from '../types'
import {
  TrendingDown, TrendingUp, ArrowLeftRight,
  DollarSign, CalendarDays, Tag, Wallet,
  CreditCard, StickyNote, CheckCircle2, Clock,
  Layers, Repeat2, Zap,
} from 'lucide-react'
import { cn } from '../lib/utils'

interface TransactionModalProps {
  open: boolean
  onClose: () => void
  defaultType?: TransactionType
}

const paymentMethods = [
  { value: 'pix', label: 'Pix' },
  { value: 'debit', label: 'Débito' },
  { value: 'credit_card', label: 'Crédito' },
  { value: 'cash', label: 'Dinheiro' },
  { value: 'boleto', label: 'Boleto' },
  { value: 'transfer', label: 'Transferência' },
]

function parseCurrency(val: string): string {
  const digits = val.replace(/\D/g, '')
  if (!digits) return ''
  const num = parseInt(digits, 10) / 100
  return num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function toFloat(val: string): number {
  return parseFloat(val.replace(/\./g, '').replace(',', '.')) || 0
}

export default function TransactionModal({ open, onClose, defaultType }: TransactionModalProps) {
  const {
    accounts, categories, creditCards,
    addTransaction, createInstallmentPurchase,
  } = useData()

  const [type, setType] = useState<TransactionType>(defaultType || 'expense')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayISO())
  const [categoryId, setCategoryId] = useState('')
  const [accountId, setAccountId] = useState('')
  const [creditCardId, setCreditCardId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [status, setStatus] = useState<'pending' | 'paid'>('pending')
  const [observation, setObservation] = useState('')
  const [transferTo, setTransferTo] = useState('')
  const [saving, setSaving] = useState(false)

  // Parcelamento
  const [installments, setInstallments] = useState(1)
  const [useInstallments, setUseInstallments] = useState(false)

  useEffect(() => {
    if (open) {
      setType(defaultType || 'expense')
      setDescription('')
      setAmount('')
      setDate(todayISO())
      setCategoryId('')
      setAccountId(accounts[0]?.id ?? '')
      setCreditCardId('')
      setPaymentMethod('')
      setStatus('pending')
      setObservation('')
      setTransferTo('')
      setInstallments(1)
      setUseInstallments(false)
    }
  }, [open, defaultType]) // eslint-disable-line

  const filteredCategories = categories.filter(
    (c) => !c.parent_id && (type === 'transfer' ? true : c.type === type),
  )

  const amountFloat = toFloat(amount)
  const installmentValue = installments > 1 ? amountFloat / installments : amountFloat
  const canSave = description.trim() !== '' && amountFloat > 0

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAmount(parseCurrency(e.target.value))
  }

  const handleSave = async () => {
    if (!canSave) return
    setSaving(true)
    try {
      if (type === 'transfer') {
        if (!accountId || !transferTo) return
        addTransaction({
          description,
          amount: amountFloat,
          date,
          type: 'transfer',
          status: 'paid',
          transfer_account_id: transferTo,
          account_id: accountId || null,
          observation: observation || null,
        })
      } else if (type === 'expense' && useInstallments && installments > 1 && creditCardId) {
        createInstallmentPurchase(
          description,
          amountFloat,
          installments,
          date,
          creditCardId,
          categoryId || null,
          accountId || null,
        )
      } else {
        addTransaction({
          description,
          amount: amountFloat,
          date,
          type,
          category_id: categoryId || null,
          account_id: accountId || null,
          credit_card_id: creditCardId || null,
          payment_method: paymentMethod || null,
          status,
          observation: observation || null,
        })
      }
      onClose()
    } catch (err) {
      alert('Erro ao salvar: ' + (err instanceof Error ? err.message : 'desconhecido'))
    } finally {
      setSaving(false)
    }
  }

  const typeConfig = {
    expense: {
      label: 'Despesa',
      icon: TrendingDown,
      active: 'bg-red-500/15 text-red-400 ring-1 ring-red-500/50',
      inactive: 'text-gray-500 hover:text-gray-300 hover:bg-white/5',
      saveBtn: 'bg-red-500 hover:bg-red-600',
      dot: 'bg-red-500',
    },
    income: {
      label: 'Receita',
      icon: TrendingUp,
      active: 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/50',
      inactive: 'text-gray-500 hover:text-gray-300 hover:bg-white/5',
      saveBtn: 'bg-emerald-500 hover:bg-emerald-600',
      dot: 'bg-emerald-500',
    },
    transfer: {
      label: 'Transferência',
      icon: ArrowLeftRight,
      active: 'bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/50',
      inactive: 'text-gray-500 hover:text-gray-300 hover:bg-white/5',
      saveBtn: 'bg-blue-500 hover:bg-blue-600',
      dot: 'bg-blue-500',
    },
  }
  const cfg = typeConfig[type]

  return (
    <Modal open={open} onClose={onClose} title="" size="md">
      <div className="space-y-5">

        {/* ── Tipo ── */}
        <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-white/5">
          {(Object.entries(typeConfig) as [TransactionType, typeof cfg][]).map(([t, c]) => {
            const Icon = c.icon
            return (
              <button
                key={t}
                onClick={() => setType(t)}
                className={cn(
                  'flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all',
                  type === t ? c.active : c.inactive,
                )}
              >
                <Icon size={15} />
                {c.label}
              </button>
            )
          })}
        </div>

        {/* ── Descrição + Valor ── */}
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="label">Descrição</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                type === 'income' ? 'Ex: Salário, Freelance…'
                : type === 'expense' ? 'Ex: Mercado, Aluguel…'
                : 'Ex: Reserva de emergência'
              }
              className="input"
              autoFocus
            />
          </div>

          <div>
            <label className="label">
              <span className="flex items-center gap-1.5">
                <DollarSign size={13} className="text-gray-400" /> Valor (R$)
              </span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={amount}
              onChange={handleAmountChange}
              placeholder="0,00"
              className="input font-mono text-base"
            />
          </div>

          <div>
            <label className="label">
              <span className="flex items-center gap-1.5">
                <CalendarDays size={13} className="text-gray-400" /> Data
              </span>
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input"
            />
          </div>
        </div>

        {/* ── Transferência ── */}
        {type === 'transfer' ? (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Conta de origem</label>
              <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className="input">
                <option value="">Selecione…</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}{a.bank ? ` · ${a.bank}` : ''}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Conta de destino</label>
              <select value={transferTo} onChange={(e) => setTransferTo(e.target.value)} className="input">
                <option value="">Selecione…</option>
                {accounts.filter((a) => a.id !== accountId).map((a) => (
                  <option key={a.id} value={a.id}>{a.name}{a.bank ? ` · ${a.bank}` : ''}</option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <>
            {/* ── Categoria + Conta ── */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">
                  <span className="flex items-center gap-1.5">
                    <Tag size={13} className="text-gray-400" /> Categoria
                  </span>
                </label>
                <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="input">
                  <option value="">Sem categoria</option>
                  {filteredCategories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">
                  <span className="flex items-center gap-1.5">
                    <Wallet size={13} className="text-gray-400" /> Conta
                  </span>
                </label>
                <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className="input">
                  <option value="">Sem conta</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}{a.bank ? ` · ${a.bank}` : ''}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* ── Cartão + Forma de pagamento ── */}
            {type === 'expense' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">
                    <span className="flex items-center gap-1.5">
                      <CreditCard size={13} className="text-gray-400" /> Cartão de crédito
                    </span>
                  </label>
                  <select value={creditCardId} onChange={(e) => setCreditCardId(e.target.value)} className="input">
                    <option value="">Nenhum</option>
                    {creditCards.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Forma de pagamento</label>
                  <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="input">
                    <option value="">Selecione…</option>
                    {paymentMethods.map((m) => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* ── Parcelamento (só com cartão) ── */}
            {type === 'expense' && creditCardId && (
              <div
                className={cn(
                  'rounded-2xl border p-4 transition-all',
                  useInstallments
                    ? 'border-violet-500/40 bg-violet-500/5'
                    : 'border-white/10 bg-white/3',
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className={cn(
                      'w-8 h-8 rounded-lg flex items-center justify-center',
                      useInstallments ? 'bg-violet-500/20' : 'bg-white/10',
                    )}>
                      <Layers size={15} className={useInstallments ? 'text-violet-400' : 'text-gray-400'} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-200">Parcelar compra</p>
                      <p className="text-xs text-gray-500">Divide o valor em várias faturas</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUseInstallments(!useInstallments)}
                    className={cn(
                      'relative w-11 h-6 rounded-full transition-colors duration-200',
                      useInstallments ? 'bg-violet-500' : 'bg-gray-700',
                    )}
                  >
                    <span className={cn(
                      'absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200',
                      useInstallments ? 'translate-x-5' : 'translate-x-0',
                    )} />
                  </button>
                </div>

                {useInstallments && (
                  <div className="mt-4 space-y-3">
                    <div>
                      <label className="label">Número de parcelas</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={2}
                          max={24}
                          value={installments}
                          onChange={(e) => setInstallments(Number(e.target.value))}
                          className="flex-1 accent-violet-500"
                        />
                        <span className="w-16 text-center text-sm font-semibold text-violet-400 bg-violet-500/10 border border-violet-500/30 rounded-lg py-1">
                          {installments}×
                        </span>
                      </div>
                    </div>
                    {amountFloat > 0 && (
                      <div className="flex items-center justify-between text-xs text-gray-400 bg-white/5 rounded-xl px-3 py-2">
                        <span>{installments}× de</span>
                        <span className="font-semibold text-violet-300">
                          R$ {installmentValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                        <span>= R$ {amountFloat.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ── Status ── */}
            <div>
              <label className="label">Status</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStatus('pending')}
                  className={cn(
                    'flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all',
                    status === 'pending'
                      ? 'bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/50'
                      : 'bg-white/5 text-gray-500 hover:text-gray-300 hover:bg-white/8',
                  )}
                >
                  <Clock size={15} />
                  Pendente
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('paid')}
                  className={cn(
                    'flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all',
                    status === 'paid'
                      ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/50'
                      : 'bg-white/5 text-gray-500 hover:text-gray-300 hover:bg-white/8',
                  )}
                >
                  <CheckCircle2 size={15} />
                  {type === 'income' ? 'Recebido' : 'Pago'}
                </button>
              </div>
            </div>
          </>
        )}

        {/* ── Observação ── */}
        <div>
          <label className="label">
            <span className="flex items-center gap-1.5">
              <StickyNote size={13} className="text-gray-400" /> Observação
              <span className="text-gray-600 font-normal">(opcional)</span>
            </span>
          </label>
          <textarea
            value={observation}
            onChange={(e) => setObservation(e.target.value)}
            placeholder="Adicione uma observação…"
            className="input resize-none"
            rows={2}
          />
        </div>

        {/* ── Ações ── */}
        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-xl text-sm font-medium text-gray-400 bg-white/5 hover:bg-white/10 hover:text-gray-200 transition-all"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !canSave}
            className={cn(
              'flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold text-white transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100',
              cfg.saveBtn,
            )}
          >
            {saving ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Zap size={15} />
                {useInstallments && installments > 1
                  ? `Parcelar em ${installments}×`
                  : type === 'income' ? 'Registrar receita'
                  : type === 'expense' ? 'Registrar despesa'
                  : 'Registrar transferência'
                }
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  )
}
