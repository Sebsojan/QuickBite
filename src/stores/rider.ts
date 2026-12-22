
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

import type { Rider, Delivery, DeliveryStatus }
  from '../types/rider';

import { mockDeliveries } from '../data/riderMock';

export const useRiderStore = defineStore('rider', () => {

  const rider = ref<Rider | null>(null);

  const isAuthenticated = ref(false);

  const isOnline = ref(false);

  const freshDeliveries = () => mockDeliveries.map(d => ({ ...d, items: [...d.items] }));

  const deliveries = ref<Delivery[]>(freshDeliveries());

  const activeDelivery = ref<Delivery | null>(null);

  // Mock login
  function login(name: string, email: string, phone = '') {
    resetSession();

    rider.value = {
      id: 'RIDER001',
      name,
      email,
      phone
    };

    isAuthenticated.value = true;
  }

  // Clear everything that belongs to one rider's session
  function resetSession() {
    rider.value = null;
    isAuthenticated.value = false;
    isOnline.value = false;
    activeDelivery.value = null;
    deliveries.value = freshDeliveries();
    completedDeliveries.value = 2;
  }

  // Logout
  function logout() {
    resetSession();
  }

  // Online / Offline
  function toggleAvailability() {
    isOnline.value = !isOnline.value;
  }

  // Available delivery requests
  const availableDeliveries = computed(() => {
    if (!isOnline.value || activeDelivery.value) {
      return [];
    }

    return deliveries.value;
  });

  // Accept delivery
  function acceptDelivery(id: string) {
    if (!isOnline.value || activeDelivery.value) return;

    const delivery = deliveries.value.find(
      item => item.id === id
    );

    if (!delivery) return;

    activeDelivery.value = {
      ...delivery,
      status: 'accepted'
    };

    deliveries.value = deliveries.value.filter(
      item => item.id !== id
    );
  }

  // Update delivery status
  function updateDeliveryStatus(status: DeliveryStatus) {
    if (!activeDelivery.value) return;

    activeDelivery.value = {
      ...activeDelivery.value,
      status
    };

    if (status === 'delivered') {
  completedDeliveries.value++;
  activeDelivery.value = null;
}
  }

  const completedDeliveries = ref(2);

  return {
    rider,
    isAuthenticated,
    isOnline,
    deliveries,
    activeDelivery,
    availableDeliveries,
    completedDeliveries,
    login,
    logout,
    toggleAvailability,
    acceptDelivery,
    updateDeliveryStatus
  };
});
