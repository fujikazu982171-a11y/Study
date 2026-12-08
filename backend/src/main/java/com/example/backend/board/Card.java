package com.example.backend.board;

import java.time.LocalDate;

import org.hibernate.annotations.DynamicUpdate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** カード（cards テーブル） */
@Entity
@Table(name = "cards")
// 変えた列だけを更新する。タイトルと期限の保存が重なっても、互いに古い値で上書きしない
@DynamicUpdate
public class Card {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "list_id", nullable = false)
	private Long listId;

	@Column(nullable = false)
	private String title;

	private String description;

	@Column(name = "due_date")
	private LocalDate dueDate;

	@Column(nullable = false)
	private int position;

	/** 優先度。付けていなければ null */
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "label_id")
	private Label label;

	protected Card() {
	}

	/** 新しいカードを作る。id は保存するときにデータベースが付ける */
	Card(Long listId, String title, int position) {
		this.listId = listId;
		this.title = title;
		this.position = position;
	}

	/** タイトルを変える。他の項目は変えない */
	void changeTitle(String title) {
		this.title = title;
	}

	/** 期限を変える。null にすると解除する */
	void changeDueDate(LocalDate dueDate) {
		this.dueDate = dueDate;
	}

	/** 説明を変える。null にすると説明なし */
	void changeDescription(String description) {
		this.description = description;
	}

	/** 置き場所（どのリストの、上から何番目か）を変える */
	void moveTo(Long listId, int position) {
		this.listId = listId;
		this.position = position;
	}

	/** ラベル（優先度）を付ける。付けられるのは1つなので、別のラベルが付いていれば入れ替わる */
	void attachLabel(Label label) {
		this.label = label;
	}

	/** ラベルを外す。付いていないラベルを指定しても、何も起きない */
	void detachLabel(Label target) {
		if (label != null && label.getId().equals(target.getId())) {
			label = null;
		}
	}

	public Long getId() {
		return id;
	}

	public Long getListId() {
		return listId;
	}

	public String getTitle() {
		return title;
	}

	public String getDescription() {
		return description;
	}

	public LocalDate getDueDate() {
		return dueDate;
	}

	public int getPosition() {
		return position;
	}

	public Label getLabel() {
		return label;
	}

}
