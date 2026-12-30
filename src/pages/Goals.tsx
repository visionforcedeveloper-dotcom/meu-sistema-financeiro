import { useState } from 'react'
import { useData } from '../context/DataContext'
import { formatCurrency, formatDate, cn, todayISO } from '../lib/utils'
import Modal from '../components/ui/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import { Target, Pencil, Trash2, Plus, CheckCircle2, Clock } from 'lucide-react'
import type { FinancialGoal } from '../types'

export default function Goals() {
  const { financialGoals, addGoal, updateGoal, deleteGoal, loading } = useData()
  const [addOpen, setAddOpen] = useState(false)
  const [editGoal, setEditGoal] = useState<FinancialGoal | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-pink-500/30 border-t-pink-500 rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="space-y-5 max-w-7xl mx-auto py-2 lg:py-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Metas Financeiras</h1>
          <p className="text-sm text-gray-400 mt-0.5">Acompanhe seu progresso rumo aos seus objetivos.</p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-sm font-semibold transition-all active:scale-95"
        >
          <Plus size={16} /> Nova meta
        </button>
      </div>

      {financialGoals.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Target size={32} />}
            title="Nenhuma meta criada"
            message="Defina metas financeiras para acompanhar seu progresso e visualizá-las no dashboard."
            action={
              <button onClick={() => setAddOpen(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-sm font-semibold transition-all">
                <Plus size={16} /> Nova meta
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {financialGoals.map((goal) => {
            const percentage = goal.target_amount > 0
              ? Math.min((goal.current_amount / goal.target_amount) * 100, 100)
              : 0
            const remaining = Math.max(goal.target_amount - goal.current_amount, 0)
            const isComplete = goal.current_amount >= goal.target_amount
            const isExpired = goal.deadline && goal.deadline < todayISO() && !isComplete

            return (
              <div
                key={goal.id}
                className="relative overflow-hidden rounded-2xl p-5 space-y-4"
                style={{
                  background: 'linear-gradient(135deg, #1a0a1f 0%, #120818 100%)',
                  border: `1px solid ${isComplete ? 'rgba(34,197,94,0.3)' : 'rgba(236,72,153,0.2)'}`,
                }}
              >
                {/* Brilho de fundo */}
                <div className="absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl opacity-10 pointer-events-none"
                  style={{ background: isComplete ? '#22c55e' : '#ec4899' }} />

                {/* Header */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center',
                      isComplete ? 'bg-green-500/20 text-green-400' : 'bg-pink-500/20 text-pink-400',
                    )}>
                      {isComplete ? <CheckCircle2 size={20} /> : <Target size={20} />}
                    </div>
                    <div>
                      <p className="font-semibold text-white">{goal.name}</p>
                      {goal.deadline && (
                        <p className={cn('text-xs flex items-center gap-1 mt-0.5', isExpired ? 'text-red-400' : 'text-gray-500')}>
                          <Clock size={10} />
                          {isExpired ? 'Prazo vencido · ' : 'Prazo: '}
                          {formatDate(goal.deadline)}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setEditGoal(goal)} className="p-1.5 rounded-lg hover:bg-white/10 text-gray-500 hover:text-gray-300 transition-all">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => setDeleteId(goal.id)} className="p-1.5 rounded-lg hover:bg-red-500/20 text-gray-500 hover:text-red-400 transition-all">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {goal.description && (
                  <p className="text-sm text-gray-400">{goal.description}</p>
                )}

                {/* Valores */}
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xs text-gray-500 mb-0.5">Acumulado</p>
                    <p className="text-xl font-bold text-white">{formatCurrency(goal.current_amount)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500 mb-0.5">Objetivo</p>
                    <p className="text-sm font-semibold text-gray-300">{formatCurrency(goal.target_amount)}</p>
                  </div>
                </div>

                {/* Barra de progresso */}
                <div className="space-y-1.5">
                  <div className="h-2.5 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${percentage}%`,
                        background: isComplete
                          ? 'linear-gradient(90deg, #22c55e, #16a34a)'
                          : 'linear-gradient(90deg, #ec4899, #db2777)',
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className={cn('font-semibold', isComplete ? 'text-green-400' : 'text-pink-400')}>
                      {percentage.toFixed(0)}%
                    </span>
                    {!isComplete ? (
                      <span className="text-gray-500">Faltam {formatCurrency(remaining)}</span>
                    ) : (
                      <span className="text-green-400 font-medium">Meta atingida!</span>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {addOpen && (
        <GoalFormModal onClose={() => setAddOpen(false)} onSave={async (data) => { addGoal(data); setAddOpen(false) }} />
      )}
      {editGoal && (
        <GoalFormModal goal={editGoal} onClose={() => setEditGoal(null)} onSave={async (data) => { updateGoal(editGoal.id, data); setEditGoal(null) }} />
      )}
      <ConfirmDialog
        open={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={() => { if (deleteId) deleteGoal(deleteId) }}
        title="Excluir meta"
        message="Tem certeza que deseja excluir esta meta?"
        confirmLabel="Excluir"
      />
    </div>
  )
}

interface GoalFormProps {
  goal?: FinancialGoal
  onClose: () => void
  onSave: (data: Partial<FinancialGoal>) => Promise<void>
}

function GoalFormModal({ goal, onClose, onSave }: GoalFormProps) {
  const [name, setName] = useState(goal?.name || '')
  const [targetAmount, setTargetAmount] = useState(goal ? String(goal.target_amount) : '')
  const [currentAmount, setCurrentAmount] = useState(goal ? String(goal.current_amount) : '')
  const [deadline, setDeadline] = useState(goal?.deadline || '')
  const [description, setDescription] = useState(goal?.description || '')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!name || !targetAmount) return
    setSaving(true)
    try {
      await onSave({
        name,
        target_amount: parseFloat(targetAmount),
        current_amount: parseFloat(currentAmount) || 0,
        deadline: deadline || null,
        description: description || null,
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={true} onClose={onClose} title={goal ? 'Editar Meta' : 'Nova Meta'} size="md">
      <div className="space-y-4">
        <div>
          <label className="label">Nome da meta</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Comprar notebook, Viagem, Reserva…" className="input" autoFocus />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Valor objetivo (R$)</label>
            <input type="number" step="0.01" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} placeholder="5.000,00" className="input" />
          </div>
          <div>
            <label className="label">Valor acumulado (R$)</label>
            <input type="number" step="0.01" value={currentAmount} onChange={(e) => setCurrentAmount(e.target.value)} placeholder="0,00" className="input" />
          </div>
        </div>
        <div>
          <label className="label">Prazo <span className="text-gray-500 font-normal">(opcional)</span></label>
          <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="input" />
        </div>
        <div>
          <label className="label">Descrição <span className="text-gray-500 font-normal">(opcional)</span></label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="input resize-none" rows={2} placeholder="Descreva sua meta…" />
        </div>
        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl text-sm font-medium text-gray-400 bg-white/5 hover:bg-white/10 transition-all">
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !name || !targetAmount}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold text-white bg-pink-500 hover:bg-pink-600 transition-all active:scale-95 disabled:opacity-40"
          >
            {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : (goal ? 'Salvar alterações' : 'Criar meta')}
          </button>
        </div>
      </div>
    </Modal>
  )
}
