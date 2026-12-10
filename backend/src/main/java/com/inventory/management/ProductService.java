
package com.inventory.management;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final InventoryTransactionRepository transactionRepository;

    public ProductService(
            ProductRepository productRepository,
            InventoryTransactionRepository transactionRepository) {

        this.productRepository = productRepository;
        this.transactionRepository = transactionRepository;
    }

    // Add a new product
    public Product addProduct(Product product) {
        return productRepository.save(product);
    }

    // Get all products
    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    // Get product by ID
    public Product getProductById(Long id) {
        return productRepository.findById(id).orElse(null);
    }

    // Update product and record stock transaction
    @Transactional
    public Product updateProduct(Long id, Product updatedProduct) {

        Product existingProduct = productRepository.findById(id)
                .orElse(null);

        if (existingProduct == null) {
            return null;
        }

        int previousQuantity = existingProduct.getQuantity();
        int newQuantity = updatedProduct.getQuantity();

        existingProduct.setName(updatedProduct.getName());
        existingProduct.setCategory(updatedProduct.getCategory());
        existingProduct.setQuantity(newQuantity);

        Product savedProduct = productRepository.save(existingProduct);

        // Record transaction only when stock quantity changes
        if (newQuantity > previousQuantity) {

            InventoryTransaction transaction = new InventoryTransaction(
                    savedProduct.getId(),
                    savedProduct.getName(),
                    "RESTOCK",
                    newQuantity - previousQuantity,
                    previousQuantity,
                    newQuantity,
                    java.time.LocalDateTime.now()
            );

            transactionRepository.save(transaction);

        } else if (newQuantity < previousQuantity) {

            InventoryTransaction transaction = new InventoryTransaction(
                    savedProduct.getId(),
                    savedProduct.getName(),
                    "REDUCTION",
                    previousQuantity - newQuantity,
                    previousQuantity,
                    newQuantity,
                    java.time.LocalDateTime.now()
            );

            transactionRepository.save(transaction);
        }

        return savedProduct;
    }

    // Delete product
    public void deleteProduct(Long id) {
        productRepository.deleteById(id);
    }
}
