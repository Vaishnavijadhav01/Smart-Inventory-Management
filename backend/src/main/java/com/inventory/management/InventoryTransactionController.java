
package com.inventory.management;

import java.util.List;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/transactions")
@CrossOrigin(origins = "http://localhost:5173")
public class InventoryTransactionController {

    private final InventoryTransactionService transactionService;

    public InventoryTransactionController(
            InventoryTransactionService transactionService) {
        this.transactionService = transactionService;
    }

    // Get all inventory transactions
    @GetMapping
    public List<InventoryTransaction> getAllTransactions() {
        return transactionService.getAllTransactions();
    }
}
