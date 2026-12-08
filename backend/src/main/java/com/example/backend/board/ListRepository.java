package com.example.backend.board;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ListRepository extends JpaRepository<ListEntity, Long> {

	List<ListEntity> findAllByOrderByPositionAsc();

	/** いちばん右のリスト */
	Optional<ListEntity> findFirstByOrderByPositionDesc();

	/**
	 * 並び順の番号を読んで書き換える処理を、1つずつ順番に行うためのロック。
	 * 同時に登録しても番号が重ならない。トランザクションが終わると自動で外れる
	 */
	@Query(value = "select 1 from pg_advisory_xact_lock(1)", nativeQuery = true)
	int lockPositions();

}
