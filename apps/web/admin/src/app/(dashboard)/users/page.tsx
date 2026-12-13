'use client'

import { Suspense } from 'react'
import PageHeader from '@/components/PageHeader'
import UserTableFilters from '@/components/users/UserTableFilters'
import SelectedUsersActions from '@/components/users/SelectedUsersActions'
import UserTable from '@/components/users/UserTable'
import UserPagination from '@/components/users/UserPagination'
import {
  useUsersPage,
  UserStatsGrid,
  UserModalsContainer,
} from '@/components/users/users-page'

function UsersPageContent() {
  const {
    config,
    data,
    loading,
    error,
    filters,
    selection,
    pagination,
    modalsState,
    modalsHandlers,
    tableActions,
    pageActions,
  } = useUsersPage()

  return (
    <div className="text-right pb-10" dir="rtl">
      {/* Header, with the stat cards inside it (Figma 5634:68349) */}
      <PageHeader
        breadcrumbs={config.breadcrumbs.slice(1)}
        title={config.title}
        subtitle={config.subtitle}
        hideHomeIcon
        flush
        primaryAction={{
          label: config.addLabel,
          onClick: pageActions.handleAddUser,
        }}
        secondaryAction={{
          label: 'تصدير البيانات',
          onClick: pageActions.handleExport,
        }}
      >
        <UserStatsGrid totalTitle={config.totalStatTitle} stats={data.stats} />
      </PageHeader>

      {/* Floating Action Modals and Success Toast */}
      <UserModalsContainer state={modalsState} handlers={modalsHandlers} />

      {/* Search and filters: a full-width row under the header (Figma 5634:68399) */}
      <div className="-mx-6 md:-mx-8">
        <UserTableFilters
          searchQuery={filters.searchQuery}
          onSearchChange={filters.handleSearchChange}
          selectedStatus={filters.statusFilter}
          onStatusChange={filters.handleStatusFilterChange}
          selectedSubscription={filters.subscriptionFilter}
          onSubscriptionChange={filters.handleSubscriptionFilterChange}
          dateSort={filters.dateSort}
          onDateSortToggle={filters.handleDateSortToggle}
        />
      </div>

      {/* Rows selected: a full-width bar under the filters (Figma 5634:69156) */}
      <div className="-mx-6 md:-mx-8">
        <SelectedUsersActions
          selectedCount={selection.selectedIds.length}
          onClearSelection={selection.handleClearSelection}
          onBulkNotification={selection.handleBulkNotification}
          onBulkCoupon={selection.handleOpenBulkCoupon}
          onBulkExport={selection.handleBulkExport}
          onBulkSuspend={selection.handleBulkSuspend}
          onBulkBlock={selection.handleBulkBlock}
        />
      </div>

      {/* Error Alert Banner */}
      {error && (
        <div className="mt-5 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg font-['Cairo'] text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={() => pageActions.loadUsers()}
            className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 font-semibold cursor-pointer"
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {/* The table card (Figma 5634:68426) */}
      <div className="mt-5 bg-white border border-[#ECECEC] rounded-lg flex flex-col gap-0 overflow-hidden pb-3">
        <UserTable
          users={data.data}
          selectedIds={selection.selectedIds}
          onSelectRow={selection.handleToggleSelectRow}
          onSelectAll={selection.handleToggleSelectAll}
          loading={loading}
          onViewUser={tableActions.handleViewUser}
          onStatusChange={tableActions.handleStatusChange}
          onDeleteUser={tableActions.handleDeleteUser}
          onSendNotification={tableActions.handleSendNotification}
          onChangePlan={tableActions.handleChangePlan}
          onAddCoupon={tableActions.handleAddCoupon}
          onSuspendUser={modalsHandlers.setSuspendModalUser}
          onReactivateUser={modalsHandlers.setReactivateModalUser}
          onBlockUser={modalsHandlers.setBlockModalUser}
          onResetPassword={modalsHandlers.setResetPasswordModalUser}
          userLabel="اسم المستخدم"
          entityName={config.entityName}
        />
      </div>

      {/* Pagination, under the card (Figma 5634:68674) */}
      <UserPagination
        plain
        currentPage={pagination.currentPage}
        totalPages={pagination.totalPages}
        totalItems={pagination.totalItems}
        currentCount={pagination.currentCount}
        itemLabel="مستخدم"
        onPageChange={pagination.setCurrentPage}
      />
    </div>
  )
}

export default function UsersPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 text-right" dir="rtl">
          <PageHeader
            breadcrumbs={['إدارة الحسابات', 'الأفراد']}
            title="المستخدمون"
            subtitle="إدارة جميع حسابات المنصة، ومتابعة الاشتراكات والحالة والنشاط."
          />
        </div>
      }
    >
      <UsersPageContent />
    </Suspense>
  )
}
