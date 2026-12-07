package com.example.backend.board;

import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.Set;

import org.hibernate.annotations.DynamicUpdate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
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

	@ManyToMany
	@JoinTable(name = "card_labels",
			joinColumns = @JoinColumn(name = "card_id"),
			inverseJoinColumns = @JoinColumn(name = "label_id"))
	private Set<Label> labels = new LinkedHashSet<>();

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

	/** ラベル（優先度）を付ける。付けられるのは1つなので、別のラベルが付いていれば入れ替える */
	void addLabel(Label label) {
		labels.removeIf(own -> !own.equals(label));
		labels.add(label);
	}

	/** ラベルを外す。付いていないラベルを外しても、何も起きない */
	void removeLabel(Label label) {
		labels.remove(label);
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

	public Set<Label> getLabels() {
		return labels;
	}

}
