
package com.inventory.management;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;

@Service
public class InventoryTransactionService {

    private final InventoryTransactionRepository transactionRepository;

    public InventoryTransactionService(
            InventoryTransactionRepository transactionRepository) {
        this.transactionRepository = transactionRepository;
    }

    // Save a new inventory transaction
    public InventoryTransaction saveTransaction(
            Long productId,
            String productName,
            String transactionType,
            Integer quantityChanged,
            Integer previousQuantity,
            Integer newQuantity) {

        InventoryTransaction transaction = new InventoryTransaction(
                productId,
                productName,
                transactionType,
                quantityChanged,
                previousQuantity,
                newQuantity,
                LocalDateTime.now()
        );

        return transactionRepository.save(transaction);
    }

    // Get all transactions (latest first)
    public List<InventoryTransaction> getAllTransactions() {
        return transactionRepository.findAllByOrderByTransactionDateDesc();
    }
}
