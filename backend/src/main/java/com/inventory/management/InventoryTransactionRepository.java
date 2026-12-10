
package com.inventory.management;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface InventoryTransactionRepository
        extends JpaRepository<InventoryTransaction, Long> {

    List<InventoryTransaction> findAllByOrderByTransactionDateDesc();
}
