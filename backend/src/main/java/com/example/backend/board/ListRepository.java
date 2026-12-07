package com.example.backend.board;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ListRepository extends JpaRepository<ListEntity, Long> {

	List<ListEntity> findAllByOrderByPositionAsc();

	/** いちばん右のリスト */
	Optional<ListEntity> findFirstByOrderByPositionDesc();

}
