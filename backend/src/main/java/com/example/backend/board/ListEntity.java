package com.example.backend.board;

import org.hibernate.annotations.DynamicUpdate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** リスト（lists テーブル） */
@Entity
@Table(name = "lists")
// 変えた列だけを更新する。名前の変更と並べ替えが重なっても、互いに古い値で上書きしない
@DynamicUpdate
public class ListEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false)
	private String name;

	@Column(nullable = false)
	private int position;

	protected ListEntity() {
	}

	public ListEntity(String name, int position) {
		this.name = name;
		this.position = position;
	}

	public Long getId() {
		return id;
	}

	public String getName() {
		return name;
	}

	public int getPosition() {
		return position;
	}

	public void changeName(String name) {
		this.name = name;
	}

	/** 左から何番目かを変える */
	void moveTo(int position) {
		this.position = position;
	}

}
