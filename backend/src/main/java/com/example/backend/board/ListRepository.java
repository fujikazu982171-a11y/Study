package com.example.backend.board;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ListRepository extends JpaRepository<ListEntity, Long> {

	List<ListEntity> findAllByOrderByPositionAsc();

}
