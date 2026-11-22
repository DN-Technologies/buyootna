import { fireEvent, render } from '@testing-library/react-native';

import { AppNotification } from '@/shared/api/notifications.service';

import NotificationOptionsMenu from '../NotificationOptionsMenu';

const mockNotification: AppNotification = {
  id: 'notif-1',
  userId: 'user-1',
  type: 'IDENTITY_APPROVED',
  title: 'عقار جديد',
  body: 'تفاصيل العقار',
  identityId: null,
  isRead: false,
  createdAt: new Date().toISOString(),
};

describe('NotificationOptionsMenu', () => {
  // QA: an outside tap left the menu open and blocked the screen (back too)
  it('closes on a tap anywhere outside: the backdrop fills the screen', async () => {
    const onClose = jest.fn();
    const { getByTestId } = await render(
      <NotificationOptionsMenu
        visible
        notification={mockNotification}
        onClose={onClose}
        onMarkAsRead={jest.fn()}
        onDelete={jest.fn()}
      />,
    );
    const backdrop = getByTestId('notification-menu-backdrop');
    expect(backdrop).toHaveStyle({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 });
    await fireEvent.press(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders mark as read and delete actions, and triggers callbacks', async () => {
    const onMarkAsRead = jest.fn();
    const onDelete = jest.fn();
    const onClose = jest.fn();

    const { getByText } = await render(
      <NotificationOptionsMenu
        visible={true}
        notification={mockNotification}
        anchorY={200}
        onClose={onClose}
        onMarkAsRead={onMarkAsRead}
        onDelete={onDelete}
      />,
    );

    const markReadBtn = getByText('تعليم كمقروء');
    const deleteBtn = getByText('حذف');

    expect(markReadBtn).toBeTruthy();
    expect(deleteBtn).toBeTruthy();

    fireEvent.press(markReadBtn);
    expect(onClose).toHaveBeenCalled();
    expect(onMarkAsRead).toHaveBeenCalledWith(mockNotification);

    fireEvent.press(deleteBtn);
    expect(onDelete).toHaveBeenCalledWith(mockNotification);
  });

  it('renders nothing when visible is false', async () => {
    const { queryByText } = await render(
      <NotificationOptionsMenu
        visible={false}
        notification={mockNotification}
        onClose={jest.fn()}
        onMarkAsRead={jest.fn()}
        onDelete={jest.fn()}
      />,
    );

    expect(queryByText('تعليم كمقروء')).toBeNull();
    expect(queryByText('حذف')).toBeNull();
  });
});
